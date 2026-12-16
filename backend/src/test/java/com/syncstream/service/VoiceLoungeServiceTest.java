package com.syncstream.service;

import com.syncstream.dto.VoiceLoungeEventDto;
import com.syncstream.dto.VoiceParticipantDto;
import com.syncstream.model.User;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class VoiceLoungeServiceTest {

    @Test
    void joinLounge_movesUserFromPreviousLoungeAndAppliesDeafenMute() {
        VoiceLoungeService service = new VoiceLoungeService();
        User ashish = User.builder().id("u1").username("ashish").avatar("🐼").build();

        List<VoiceLoungeEventDto> firstJoin = service.joinLounge("lounge-1", ashish, false, false, false);
        assertEquals(1, firstJoin.size());
        assertEquals("lounge-1", firstJoin.get(0).getRoomId());
        assertEquals(1, firstJoin.get(0).getParticipants().size());

        // Switching directly to lounge-2 should leave lounge-1 and join lounge-2 deafened+muted
        List<VoiceLoungeEventDto> switchEvents = service.joinLounge("lounge-2", ashish, false, true, true);
        assertEquals(2, switchEvents.size());
        assertEquals("lounge-1", switchEvents.get(0).getRoomId());
        assertTrue(switchEvents.get(0).getParticipants().isEmpty());
        assertEquals("lounge-2", switchEvents.get(1).getRoomId());
        VoiceParticipantDto active = switchEvents.get(1).getParticipants().get(0);
        assertTrue(active.isDeafened());
        assertTrue(active.isMuted());
        assertTrue(active.isPttActive());
    }

    @Test
    void updateParticipantState_andDisconnectCleanup() {
        VoiceLoungeService service = new VoiceLoungeService();
        User alice = User.builder().id("u1").username("alice").avatar("🦁").build();
        User bob = User.builder().id("u2").username("bob").avatar("🦊").build();

        service.joinLounge("lounge-1", alice, false, false, false);
        service.joinLounge("lounge-1", bob, true, false, false);

        // Alice speaks -> speaking=true; Bob is muted -> speaking stays false
        VoiceLoungeEventDto afterAliceSpeaks = service.updateParticipantState("lounge-1", "u1", null, null, true, null);
        assertTrue(afterAliceSpeaks.getParticipants().stream().filter(p -> p.getUserId().equals("u1")).findFirst().orElseThrow().isSpeaking());

        VoiceLoungeEventDto afterBobSpeaks = service.updateParticipantState("lounge-1", "u2", null, null, true, null);
        assertFalse(afterBobSpeaks.getParticipants().stream().filter(p -> p.getUserId().equals("u2")).findFirst().orElseThrow().isSpeaking());

        // Disconnect removes Alice cleanly
        List<VoiceLoungeEventDto> disconnectEvents = service.removeUserFromAllLounges("u1");
        assertEquals(1, disconnectEvents.size());
        assertEquals(1, disconnectEvents.get(0).getParticipants().size());
        assertEquals("u2", disconnectEvents.get(0).getParticipants().get(0).getUserId());

        Map<String, List<VoiceParticipantDto>> all = service.getAllLoungeStates();
        assertEquals(1, all.get("lounge-1").size());
    }
}
