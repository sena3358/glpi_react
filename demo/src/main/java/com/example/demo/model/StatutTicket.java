package com.example.demo.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "statu_ticket")
public class StatutTicket {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "Id_statu_ticket")
    private Long idStatuTicket;

    @Column(name = "glpi_id")
    private Integer glpiId;

    @Column(name = "libelle")
    private String libelle;

    @Column(name = "couleur")
    private String couleur;

    public StatutTicket() {
    }

    public Long getIdStatuTicket() {
        return idStatuTicket;
    }

    public void setIdStatuTicket(Long idStatuTicket) {
        this.idStatuTicket = idStatuTicket;
    }

    public Integer getGlpiId() {
        return glpiId;
    }

    public void setGlpiId(Integer glpiId) {
        this.glpiId = glpiId;
    }

    public String getLibelle() {
        return libelle;
    }

    public void setLibelle(String libelle) {
        this.libelle = libelle;
    }

    public String getCouleur() {
        return couleur;
    }

    public void setCouleur(String couleur) {
        this.couleur = couleur;
    }
}
