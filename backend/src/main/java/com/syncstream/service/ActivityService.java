package com.syncstream.service;

import com.syncstream.model.ActivityEvent;
import com.syncstream.model.Message;
import com.syncstream.model.Room;
import com.syncstream.pubsub.RedisMessagePublisher;
import com.syncstream.repository.ActivityEventRepository;
import com.syncstream.repository.MessageRepository;
import com.syncstream.repository.RoomRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
/**
 * Persists and broadcasts real-time workspace and room-scoped activities.
 */
public class ActivityService {

    @Autowired
    private ActivityEventRepository activityEventRepository;

    @Autowired
    private RoomRepository roomRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired(required = false)
    private RedisMessagePublisher redisMessagePublisher;

    public ActivityEvent recordRoomActivity(
            String type,
            String actorId,
            String actorName,
            Room room,
            String summary) {
        if (room == null || summary == null || summary.isBlank()) {
            return null;
        }
        boolean isPrivate = room.isPrivate() || room.isDirectMessage();
        String displayRoomName = room.isDirectMessage() ? "Direct Message" : room.getName();

        ActivityEvent event = ActivityEvent.builder()
                .type(type)
                .actorId(actorId)
                .actorName(actorName != null && !actorName.isBlank() ? actorName : "Someone")
                .roomId(room.getId())
                .roomName(displayRoomName)
                .privateRoom(isPrivate)
                .summary(truncateSummary(summary))
                .createdAt(Instant.now())
                .build();

        ActivityEvent saved = activityEventRepository.save(event);

        if (redisMessagePublisher != null) {
            if (!isPrivate) {
                redisMessagePublisher.publish("syncstream:activity", saved);
            } else if (room.getMembers() != null) {
                for (String memberId : room.getMembers()) {
                    ActivityEvent scoped = ActivityEvent.builder()
                            .id(saved.getId())
                            .type(saved.getType())
                            .actorId(saved.getActorId())
                            .actorName(saved.getActorName())
                            .roomId(saved.getRoomId())
                            .roomName(saved.getRoomName())
                            .privateRoom(true)
                            .targetUserId(memberId)
                            .summary(saved.getSummary())
                            .createdAt(saved.getCreatedAt())
                            .build();
                    redisMessagePublisher.publish("syncstream:user:" + memberId + ":activity", scoped);
                }
            }
        }
        return saved;
    }

    public Map<String, Object> getActivitiesForUser(String userId, int page, int size) {
        List<Room> memberRooms = roomRepository.findByMembersContaining(userId);
        Set<String> memberRoomIds = memberRooms.stream()
                .map(Room::getId)
                .collect(Collectors.toSet());

        Page<ActivityEvent> result = activityEventRepository.findVisibleForUser(
                memberRoomIds,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))
        );

        List<ActivityEvent> items = new ArrayList<>(result.getContent());
        boolean hasMore = result.hasNext();
        long total = result.getTotalElements();

        // Seed from existing workspace rooms/messages when the activity log is empty
        if (page == 0 && items.isEmpty()) {
            List<ActivityEvent> fallback = buildFallbackHistory(memberRoomIds, size);
            items.addAll(fallback);
            hasMore = false;
            total = fallback.size();
        }

        Map<String, Object> response = new HashMap<>();
        response.put("items", items);
        response.put("hasMore", hasMore);
        response.put("totalElements", total);
        return response;
    }

    private List<ActivityEvent> buildFallbackHistory(Set<String> memberRoomIds, int limit) {
        Map<String, Room> visibleRooms = new HashMap<>();
        for (Room room : roomRepository.findAll()) {
            boolean isMember = memberRoomIds.contains(room.getId());
            if ((!room.isPrivate() && !room.isDirectMessage()) || isMember) {
                visibleRooms.put(room.getId(), room);
            }
        }
        if (visibleRooms.isEmpty()) {
            return List.of();
        }

        List<ActivityEvent> seeded = new ArrayList<>();
        Page<Message> recentMessages = messageRepository.findAll(
                PageRequest.of(0, Math.max(limit * 2, 20), Sort.by(Sort.Direction.DESC, "createdAt"))
        );
        for (Message msg : recentMessages.getContent()) {
            if (msg.isDeleted() || msg.isVanishMode()) {
                continue;
            }
            Room room = visibleRooms.get(msg.getRoomId());
            if (room == null) {
                continue;
            }
            seeded.add(ActivityEvent.builder()
                    .id("seed-msg-" + msg.getId())
                    .type(msg.getMessageType() != null ? msg.getMessageType().name() : "MESSAGE")
                    .actorId(msg.getSenderId())
                    .actorName(msg.getSenderName() != null ? msg.getSenderName() : "Member")
                    .roomId(room.getId())
                    .roomName(room.isDirectMessage() ? "Direct Message" : room.getName())
                    .privateRoom(room.isPrivate() || room.isDirectMessage())
                    .summary(summarizeMessage(msg, room))
                    .createdAt(msg.getCreatedAt() != null ? msg.getCreatedAt() : Instant.now())
                    .build());
        }

        for (Room room : visibleRooms.values()) {
            if (!room.isDirectMessage() && room.getCreatedAt() != null) {
                seeded.add(ActivityEvent.builder()
                        .id("seed-room-" + room.getId())
                        .type("ROOM_CREATED")
                        .actorId(room.getOwnerId())
                        .actorName("Workspace")
                        .roomId(room.getId())
                        .roomName(room.getName())
                        .privateRoom(room.isPrivate())
                        .summary("Created room #" + room.getName())
                        .createdAt(room.getCreatedAt())
                        .build());
            }
        }

        return seeded.stream()
                .sorted(Comparator.comparing(ActivityEvent::getCreatedAt).reversed())
                .limit(limit)
                .collect(Collectors.toList());
    }

    public static String summarizeMessage(Message message, Room room) {
        if (room != null && room.isDirectMessage()) {
            return "Sent an encrypted direct message";
        }
        if (message.isVanishMode()) {
            return "Sent a disappearing message";
        }
        if (message.getMessageType() != null) {
            switch (message.getMessageType()) {
                case POLL:
                    String q = message.getPollData() != null ? message.getPollData().getQuestion() : null;
                    return q != null ? "Started poll: \"" + q + "\"" : "Started a poll";
                case GAME_TICTACTOE:
                    return "Started a Tic-Tac-Toe game";
                case IMAGE:
                    return message.getFileName() != null ? "Shared image: " + message.getFileName() : "Shared an image";
                case AUDIO:
                    return "Shared a voice message";
                case FILE:
                    return message.getFileName() != null ? "Shared file: " + message.getFileName() : "Shared a file";
                default:
                    break;
            }
        }
        String text = message.getContent();
        if (text == null || text.isBlank()) {
            return "Sent a message";
        }
        return truncateSummary(text);
    }

    private static String truncateSummary(String text) {
        String clean = text.trim().replaceAll("\\s+", " ");
        return clean.length() > 140 ? clean.substring(0, 137) + "..." : clean;
    }
}
