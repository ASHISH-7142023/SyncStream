package com.syncstream.repository;

import com.syncstream.model.ActivityEvent;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import java.util.Collection;

public interface ActivityEventRepository extends MongoRepository<ActivityEvent, String> {

    @Query("{ '$or': [ { 'privateRoom': false }, { 'roomId': { '$in': ?0 } } ] }")
    Page<ActivityEvent> findVisibleForUser(Collection<String> memberRoomIds, Pageable pageable);
}
