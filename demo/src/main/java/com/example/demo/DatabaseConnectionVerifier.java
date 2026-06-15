package com.example.demo;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.ResultSet;

@Component
public class DatabaseConnectionVerifier implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(DatabaseConnectionVerifier.class);

    private final DataSource dataSource;

    public DatabaseConnectionVerifier(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public void run(String... args) throws Exception {
        logger.info("====================================================");
        logger.info("Verifying database connection to SQLite...");
        try (Connection connection = dataSource.getConnection()) {
            logger.info("SUCCESS: Connected to SQLite database!");
            DatabaseMetaData metaData = connection.getMetaData();
            logger.info("Database Product Name: {}", metaData.getDatabaseProductName());
            logger.info("Database Product Version: {}", metaData.getDatabaseProductVersion());
            logger.info("Driver Name: {}", metaData.getDriverName());

            logger.info("Listing existing tables in the database:");
            try (ResultSet rs = metaData.getTables(null, null, "%", new String[]{"TABLE"})) {
                boolean foundTables = false;
                while (rs.next()) {
                    foundTables = true;
                    String tableName = rs.getString("TABLE_NAME");
                    logger.info(" - Table: {}", tableName);
                }
                if (!foundTables) {
                    logger.info(" (No tables found in the database. Hibernate will create schema if entities exist.)");
                }
            }
        } catch (Exception e) {
            logger.error("ERROR: Failed to connect to the SQLite database!", e);
        }
        logger.info("====================================================");
    }
}
