package com.example.demo.controller;

import com.example.demo.model.StatutTicket;
import com.example.demo.repository.StatutTicketRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/statut-tickets")
@CrossOrigin(origins = "*") // Allow requests from the React app
public class StatutTicketController {

    @Autowired
    private StatutTicketRepository statutTicketRepository;

    @GetMapping
    public List<StatutTicket> getAllStatutTickets() {
        return statutTicketRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<StatutTicket> getStatutTicketById(@PathVariable Long id) {
        Optional<StatutTicket> statutTicket = statutTicketRepository.findById(id);
        return statutTicket.map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    public StatutTicket createStatutTicket(@RequestBody StatutTicket statutTicket) {
        return statutTicketRepository.save(statutTicket);
    }

    @PutMapping("/{id}")
    public ResponseEntity<StatutTicket> updateStatutTicket(@PathVariable Long id, @RequestBody StatutTicket statutTicketDetails) {
        Optional<StatutTicket> optionalStatutTicket = statutTicketRepository.findById(id);
        
        if (optionalStatutTicket.isPresent()) {
            StatutTicket statutTicket = optionalStatutTicket.get();
            statutTicket.setGlpiId(statutTicketDetails.getGlpiId());
            statutTicket.setLibelle(statutTicketDetails.getLibelle());
            statutTicket.setCouleur(statutTicketDetails.getCouleur());
            
            StatutTicket updatedStatutTicket = statutTicketRepository.save(statutTicket);
            return ResponseEntity.ok(updatedStatutTicket);
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStatutTicket(@PathVariable Long id) {
        if (statutTicketRepository.existsById(id)) {
            statutTicketRepository.deleteById(id);
            return ResponseEntity.ok().build();
        } else {
            return ResponseEntity.notFound().build();
        }
    }
}
