package com.example.demo.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "cout_ticket")
public class CoutTicket {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "Id_cout")
    private Long id_cout;

    @Column(name = "glpi_id_ticket")
    private Integer glpi_id_ticket;

    @Column(name = "valeur")
    private Float valeur;

    @Column(name = "valeur_reouverture")
    private Float valeur_reouverture;

    public CoutTicket() {
    }

    public Long getId_cout() {
        return id_cout;
    }

    public void setId_cout(Long id_cout) {
        this.id_cout = id_cout;
    }

    public Integer getGlpi_id_ticket() {
        return glpi_id_ticket;
    }

    public void setGlpi_id_ticket(Integer glpi_id_ticket) {
        this.glpi_id_ticket = glpi_id_ticket;
    }

    public Float getValeur() {
        return valeur;
    }

    public void setValeur(Float valeur) {
        this.valeur = valeur;
    }

    public Float getValeur_reouverture() {
        return valeur_reouverture;
    }

    public void setValeur_reouverture(Float valeur) {
        this.valeur_reouverture = valeur;
    }


    
}
