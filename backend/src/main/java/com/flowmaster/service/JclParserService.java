package com.flowmaster.service;

import com.flowmaster.dto.JobRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@Slf4j
public class JclParserService {

    /**
     * Parses a mock JCL file and extracts job steps as Job objects.
     */
    public List<JobRequest> parseJcl(String jclContent) {
        List<JobRequest> jobs = new ArrayList<>();
        String[] lines = jclContent.split("\n");

        String currentJobGroup = "JCL_IMPORT";
        JobRequest current = null;

        for (String line : lines) {
            line = line.trim();

            // Job card line: //JOBNAME  JOB ...
            if (line.matches("//[A-Z0-9]+\\s+JOB.*")) {
                String jobName = line.substring(2, line.indexOf(" ")).trim();
                currentJobGroup = jobName;

            // Step line: //STEPNAME  EXEC PGM=...
            } else if (line.matches("//[A-Z0-9]+\\s+EXEC.*")) {
                if (current != null) jobs.add(current);
                String stepName = line.substring(2, line.indexOf(" ")).trim();
                String pgm = extractParam(line, "PGM");
                String parm = extractParam(line, "PARM");

                current = new JobRequest();
                current.setName(currentJobGroup + "_" + stepName);
                current.setCommand(pgm + " " + (parm != null ? parm : ""));
                current.setJobGroup(currentJobGroup);
                current.setDependencies(new ArrayList<>());
                current.setCronExpression("0 0 2 * * ?"); // default 2am

            // Dependency comment: //* DEPENDS ON: JOBNAME
            } else if (line.startsWith("//* DEPENDS ON:") && current != null) {
                String dep = line.replace("//* DEPENDS ON:", "").trim();
                current.getDependencies().add(dep);
            }
        }

        if (current != null) jobs.add(current);
        return jobs;
    }

    private String extractParam(String line, String key) {
        Pattern p = Pattern.compile(key + "=([^,\\s']+|'[^']*')");
        Matcher m = p.matcher(line);
        return m.find() ? m.group(1).replace("'", "") : null;
    }
}
