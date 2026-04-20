package com.flowmaster.repository;

import com.flowmaster.model.JobExecutionLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface JobExecutionLogRepository extends JpaRepository<JobExecutionLog, Long> {
    List<JobExecutionLog> findByJobIdOrderByStartedAtDesc(Long jobId);
    List<JobExecutionLog> findByStartedAtAfter(LocalDateTime startedAt);
    List<JobExecutionLog> findTop10ByOrderByStartedAtDesc();
}
