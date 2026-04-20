package com.flowmaster.controller;

import com.flowmaster.dto.MetricsResponse;
import com.flowmaster.model.Job;
import com.flowmaster.model.JobExecutionLog;
import com.flowmaster.model.JobStatus;
import com.flowmaster.repository.JobExecutionLogRepository;
import com.flowmaster.repository.JobRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/metrics")
@RequiredArgsConstructor
public class MetricsController {

    private final JobRepository jobRepository;
    private final JobExecutionLogRepository logRepository;

    @GetMapping("/summary")
    public ResponseEntity<MetricsResponse> getMetricsSummary() {
        List<Job> allJobs = jobRepository.findAll();
        
        long totalJobs = allJobs.size();
        
        LocalDateTime past24h = LocalDateTime.now().minusHours(24);
        List<JobExecutionLog> logs24h = logRepository.findByStartedAtAfter(past24h);
        
        long totalRuns = logs24h.size();
        long successfulRuns = logs24h.stream().filter(l -> l.getStatus() == JobStatus.SUCCESS).count();
        long failedRuns = logs24h.stream().filter(l -> l.getStatus() == JobStatus.FAILED).count();
        
        double successRate = totalRuns > 0 ? ((double) successfulRuns / totalRuns) * 100 : 100.0;
        
        long sumDurations = logs24h.stream()
            .filter(l -> l.getDurationMs() != null)
            .mapToLong(JobExecutionLog::getDurationMs)
            .sum();
            
        long validDurationCount = logs24h.stream().filter(l -> l.getDurationMs() != null).count();
        long avgDurationMs = validDurationCount > 0 ? sumDurations / validDurationCount : 0;

        LocalDateTime todayStart = LocalDateTime.now().withHour(0).withMinute(0).withSecond(0).withNano(0);
        long failedToday = logRepository.findByStartedAtAfter(todayStart).stream()
            .filter(l -> l.getStatus() == JobStatus.FAILED)
            .count();

        MetricsResponse response = MetricsResponse.builder()
                .totalJobs(totalJobs)
                .successRate(successRate)
                .avgDurationMs(avgDurationMs)
                .failedToday(failedToday)
                .build();

        return ResponseEntity.ok(response);
    }

    @GetMapping("/history")
    public ResponseEntity<List<MetricsResponse.HistoryPoint>> getMetricsHistory() {
        LocalDateTime past24h = LocalDateTime.now().minusHours(24);
        List<JobExecutionLog> logs24h = logRepository.findByStartedAtAfter(past24h);

        Map<String, Integer> historyMap = new LinkedHashMap<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("HH:00");

        for (int i = 23; i >= 0; i--) {
            LocalDateTime time = LocalDateTime.now().minusHours(i);
            historyMap.put(time.format(formatter), 0);
        }

        for (JobExecutionLog log : logs24h) {
            if (log.getStatus() == JobStatus.SUCCESS && log.getStartedAt() != null) {
                String hour = log.getStartedAt().format(formatter);
                historyMap.put(hour, historyMap.getOrDefault(hour, 0) + 1);
            }
        }

        List<MetricsResponse.HistoryPoint> history = historyMap.entrySet().stream()
                .map(e -> new MetricsResponse.HistoryPoint(e.getKey(), e.getValue()))
                .collect(Collectors.toList());

        return ResponseEntity.ok(history);
    }
}
