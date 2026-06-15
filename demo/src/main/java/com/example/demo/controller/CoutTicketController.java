package com.example.demo.controller;

import com.example.demo.model.CoutTicket;
import com.example.demo.repository.CoutTicketRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/cout-ticket")
@CrossOrigin(origins = "*") // Allow requests from the React app
public class CoutTicketController {

    @Autowired
    private CoutTicketRepository CoutTicketRepository;

    @GetMapping
    public List<CoutTicket> getAllCoutTickets() {
        return CoutTicketRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<CoutTicket> getCoutTicketById(@PathVariable Long id) {
        Optional<CoutTicket> CoutTicket = CoutTicketRepository.findById(id);
        return CoutTicket.map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    public CoutTicket createCoutTicket(@RequestBody CoutTicket CoutTicket) {
        return CoutTicketRepository.save(CoutTicket);
    }


    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCoutTicket(@PathVariable Long id) {
        if (CoutTicketRepository.existsById(id)) {
            CoutTicketRepository.deleteById(id);
            return ResponseEntity.ok().build();
        } else {
            return ResponseEntity.notFound().build();
        }
    }
}
