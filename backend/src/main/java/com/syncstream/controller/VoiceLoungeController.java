package com.syncstream.controller;

import com.syncstream.dto.VoiceParticipantDto;
import com.syncstream.service.VoiceLoungeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * REST API exposing active participant rosters for persistent Voice Lounges.
 */
@RestController
@RequestMapping("/api/rooms/voice-lounges")
@RequiredArgsConstructor
public class VoiceLoungeController {

    private final VoiceLoungeService voiceLoungeService;

    @GetMapping
    public ResponseEntity<Map<String, List<VoiceParticipantDto>>> getActiveLounges() {
        return ResponseEntity.ok(voiceLoungeService.getAllLoungeStates());
    }
}
