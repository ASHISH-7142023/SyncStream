package com.syncstream.service;

import com.syncstream.dto.VoiceLoungeEventDto;
import com.syncstream.dto.VoiceParticipantDto;
import com.syncstream.model.User;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Tracks active participants and live audio states (mute, deafen, speaking, PTT)
 * across persistent drop-in Voice Lounges.
 */
@Service
public class VoiceLoungeService {

    private final ConcurrentHashMap<String, ConcurrentHashMap<String, VoiceParticipantDto>> lounges = new ConcurrentHashMap<>();

    public List<VoiceLoungeEventDto> joinLounge(String roomId, User user, boolean muted, boolean deafened, boolean pttActive) {
        List<VoiceLoungeEventDto> events = new ArrayList<>();

        // Leave any other active lounge so a user is only connected to one lounge at a time
        for (Map.Entry<String, ConcurrentHashMap<String, VoiceParticipantDto>> entry : lounges.entrySet()) {
            String existingRoomId = entry.getKey();
            if (!existingRoomId.equals(roomId) && entry.getValue().remove(user.getId()) != null) {
                events.add(buildEvent(existingRoomId, entry.getValue()));
            }
        }

        ConcurrentHashMap<String, VoiceParticipantDto> participantsMap =
                lounges.computeIfAbsent(roomId, k -> new ConcurrentHashMap<>());

        VoiceParticipantDto dto = VoiceParticipantDto.builder()
                .roomId(roomId)
                .userId(user.getId())
                .username(user.getUsername())
                .avatar(user.getAvatar())
                .muted(muted || deafened)
                .deafened(deafened)
                .speaking(false)
                .pttActive(pttActive)
                .joinedAt(Instant.now())
                .build();

        participantsMap.put(user.getId(), dto);
        events.add(buildEvent(roomId, participantsMap));
        return events;
    }

    public VoiceLoungeEventDto updateParticipantState(
            String roomId,
            String userId,
            Boolean muted,
            Boolean deafened,
            Boolean speaking,
            Boolean pttActive) {
        ConcurrentHashMap<String, VoiceParticipantDto> participantsMap = lounges.get(roomId);
        if (participantsMap == null) {
            return VoiceLoungeEventDto.builder().roomId(roomId).participants(List.of()).build();
        }

        VoiceParticipantDto participant = participantsMap.get(userId);
        if (participant == null) {
            return buildEvent(roomId, participantsMap);
        }

        if (deafened != null) {
            participant.setDeafened(deafened);
            if (deafened) {
                participant.setMuted(true);
                participant.setSpeaking(false);
            }
        }
        if (muted != null) {
            participant.setMuted(muted);
            if (muted) {
                participant.setSpeaking(false);
            }
        }
        if (speaking != null) {
            participant.setSpeaking(!participant.isMuted() && !participant.isDeafened() && speaking);
        }
        if (pttActive != null) {
            participant.setPttActive(pttActive);
        }

        return buildEvent(roomId, participantsMap);
    }

    public VoiceLoungeEventDto leaveLounge(String roomId, String userId) {
        ConcurrentHashMap<String, VoiceParticipantDto> participantsMap = lounges.get(roomId);
        if (participantsMap == null) {
            return VoiceLoungeEventDto.builder().roomId(roomId).participants(List.of()).build();
        }
        participantsMap.remove(userId);
        return buildEvent(roomId, participantsMap);
    }

    public List<VoiceLoungeEventDto> removeUserFromAllLounges(String userId) {
        List<VoiceLoungeEventDto> events = new ArrayList<>();
        for (Map.Entry<String, ConcurrentHashMap<String, VoiceParticipantDto>> entry : lounges.entrySet()) {
            if (entry.getValue().remove(userId) != null) {
                events.add(buildEvent(entry.getKey(), entry.getValue()));
            }
        }
        return events;
    }

    public Map<String, List<VoiceParticipantDto>> getAllLoungeStates() {
        Map<String, List<VoiceParticipantDto>> result = new HashMap<>();
        for (Map.Entry<String, ConcurrentHashMap<String, VoiceParticipantDto>> entry : lounges.entrySet()) {
            List<VoiceParticipantDto> sorted = sortedParticipants(entry.getValue());
            if (!sorted.isEmpty()) {
                result.put(entry.getKey(), sorted);
            }
        }
        return result;
    }

    private VoiceLoungeEventDto buildEvent(String roomId, ConcurrentHashMap<String, VoiceParticipantDto> map) {
        return VoiceLoungeEventDto.builder()
                .roomId(roomId)
                .participants(sortedParticipants(map))
                .build();
    }

    private List<VoiceParticipantDto> sortedParticipants(ConcurrentHashMap<String, VoiceParticipantDto> map) {
        List<VoiceParticipantDto> list = new ArrayList<>(map.values());
        list.sort(Comparator.comparing(VoiceParticipantDto::getJoinedAt, Comparator.nullsLast(Comparator.naturalOrder())));
        return list;
    }
}
