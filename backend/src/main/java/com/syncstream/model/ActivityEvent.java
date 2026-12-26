package com.syncstream.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "activities")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
/**
 * Workspace activity entry used for real-time feeds and Recent Activity history.
 */
public class ActivityEvent {

    @Id
    private String id;

    private String type;

    private String actorId;

    private String actorName;

    @Indexed
    private String roomId;

    private String roomName;

    private boolean privateRoom;

    private String targetUserId;

    private String summary;

    @Indexed
    private Instant createdAt;
}
