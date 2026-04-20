package com.flowmaster.service;

import com.flowmaster.model.Job;
import com.flowmaster.model.JobStatus;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@Slf4j
public class DagExecutorService {

    /**
     * Returns jobs in valid topological execution order.
     * Jobs with no dependencies come first.
     * Throws exception if circular dependency detected.
     */
    public List<Job> computeExecutionOrder(List<Job> jobs) {
        Map<String, Job> jobMap = jobs.stream()
            .collect(Collectors.toMap(Job::getName, j -> j));

        Map<String, Integer> inDegree = new HashMap<>();
        Map<String, List<String>> dependents = new HashMap<>(); // who depends on me?

        for (Job job : jobs) {
            inDegree.put(job.getName(), job.getDependencies().size());
            dependents.putIfAbsent(job.getName(), new ArrayList<>());
            for (String dep : job.getDependencies()) {
                dependents.computeIfAbsent(dep, k -> new ArrayList<>())
                          .add(job.getName());
            }
        }

        Queue<String> queue = new LinkedList<>();
        for (Map.Entry<String, Integer> e : inDegree.entrySet()) {
            if (e.getValue() == 0) queue.offer(e.getKey());
        }

        List<Job> ordered = new ArrayList<>();
        while (!queue.isEmpty()) {
            String current = queue.poll();
            if (jobMap.containsKey(current)) {
                ordered.add(jobMap.get(current));
            }
            for (String dependent : dependents.getOrDefault(current, List.of())) {
                inDegree.merge(dependent, -1, Integer::sum);
                if (inDegree.get(dependent) == 0) {
                    queue.offer(dependent);
                }
            }
        }

        if (ordered.size() != jobs.size()) {
            throw new IllegalStateException(
                "Circular dependency detected in job graph! " +
                "All jobs: " + jobs.size() + ", Resolved: " + ordered.size()
            );
        }
        return ordered;
    }

    /**
     * Check if all dependencies of a job have completed successfully.
     */
    public boolean areDependenciesMet(Job job, List<Job> allJobs) {
        if (job.getDependencies() == null || job.getDependencies().isEmpty()) return true;

        Map<String, JobStatus> statusMap = allJobs.stream()
            .collect(Collectors.toMap(Job::getName, Job::getStatus));

        return job.getDependencies().stream()
            .allMatch(dep -> statusMap.getOrDefault(dep, JobStatus.IDLE)
                            == JobStatus.SUCCESS);
    }

    /**
     * Returns a map of jobName -> List<dependentJobName> for DAG edges.
     */
    public Map<String, List<String>> buildAdjacencyMap(List<Job> jobs) {
        Map<String, List<String>> map = new HashMap<>();
        for (Job job : jobs) {
            map.putIfAbsent(job.getName(), new ArrayList<>());
            if (job.getDependencies() != null) {
                for (String dep : job.getDependencies()) {
                    map.computeIfAbsent(dep, k -> new ArrayList<>()).add(job.getName());
                }
            }
        }
        return map;
    }
}
