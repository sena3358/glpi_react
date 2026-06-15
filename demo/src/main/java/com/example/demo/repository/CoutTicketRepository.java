package com.example.demo.repository;

import com.example.demo.model.CoutTicket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CoutTicketRepository extends JpaRepository<CoutTicket, Long> {
}
