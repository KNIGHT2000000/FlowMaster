package com.flowmaster.websocket;

import com.flowmaster.dto.JobResponse;
import com.flowmaster.model.Job;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class JobStatusBroadcaster {
    private final SimpMessagingTemplate template;

    public void broadcast(Job job) {
        template.convertAndSend("/topic/job-status", JobResponse.from(job));
    }
}
