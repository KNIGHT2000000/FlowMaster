package com.flowmaster.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobExecutionLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long jobId;
    private String jobName;

    @Enumerated(EnumType.STRING)
    private JobStatus status;

    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
    private Long durationMs;

    @Column(length = 4000)
    private String logOutput;   // simulated output lines

    private int attemptNumber;  // 1 for first try, 2+ for retries
    private String triggeredBy; // "CRON", "MANUAL", "DEPENDENCY"
}
