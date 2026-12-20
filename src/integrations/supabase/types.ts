export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      accommodation_assignments: {
        Row: {
          accommodation_id: string
          candidate_id: string
          created_at: string
          created_by: string | null
          end_date: string | null
          id: string
          notes: string | null
          start_date: string
          status: string
        }
        ComputedFields: never
        Insert: {
          accommodation_id: string
          candidate_id: string
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          id?: string
          notes?: string | null
          start_date: string
          status?: string
        }
        Update: {
          accommodation_id?: string
          candidate_id?: string
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          id?: string
          notes?: string | null
          start_date?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "accommodation_assignments_accommodation_id_fkey"
            columns: ["accommodation_id"]
            isOneToOne: false
            referencedRelation: "accommodation_occupancy"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accommodation_assignments_accommodation_id_fkey"
            columns: ["accommodation_id"]
            isOneToOne: false
            referencedRelation: "accommodations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accommodation_assignments_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
        ]
      }
      accommodations: {
        Row: {
          address: string | null
          amenities: string[] | null
          capacity: number
          created_at: string
          description: string | null
          house_rules_template_id: string | null
          id: string
          is_active: boolean
          location: string | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          amenities?: string[] | null
          capacity: number
          created_at?: string
          description?: string | null
          house_rules_template_id?: string | null
          id?: string
          is_active?: boolean
          location?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          amenities?: string[] | null
          capacity?: number
          created_at?: string
          description?: string | null
          house_rules_template_id?: string | null
          id?: string
          is_active?: boolean
          location?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_house_rules_template"
            columns: ["house_rules_template_id"]
            isOneToOne: false
            referencedRelation: "document_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      advies_log: {
        Row: {
          advies: number
          afwijking: number | null
          artikel: string
          artikel_id: string | null
          bijgewerkt_op: string
          datum: string
          eenheid: string | null
          gegevens: NonNullable<Json>
          id: string
          later_geteld: number | null
          later_verkocht: number | null
          leerstatus: string
          leverdag: string
          methode_versie: string | null
          vestiging: string
          voorraad_artikel_id: string | null
          werkelijk_besteld: number | null
        }
        ComputedFields: never
        Insert: {
          advies: number
          afwijking?: number | null
          artikel: string
          artikel_id?: string | null
          bijgewerkt_op?: string
          datum: string
          eenheid?: string | null
          gegevens?: NonNullable<Json>
          id?: string
          later_geteld?: number | null
          later_verkocht?: number | null
          leerstatus?: string
          leverdag: string
          methode_versie?: string | null
          vestiging: string
          voorraad_artikel_id?: string | null
          werkelijk_besteld?: number | null
        }
        Update: {
          advies?: number
          afwijking?: number | null
          artikel?: string
          artikel_id?: string | null
          bijgewerkt_op?: string
          datum?: string
          eenheid?: string | null
          gegevens?: NonNullable<Json>
          id?: string
          later_geteld?: number | null
          later_verkocht?: number | null
          leerstatus?: string
          leverdag?: string
          methode_versie?: string | null
          vestiging?: string
          voorraad_artikel_id?: string | null
          werkelijk_besteld?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "advies_log_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "advies_log_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "advies_log_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "v_voorraad_stand"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "advies_log_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "voorraad_artikel"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_suggestions: {
        Row: {
          created_at: string
          created_task_id: string | null
          feedback_note: string | null
          id: string
          impact_score: number | null
          location: string
          reasoning: string
          suggestion_text: string
          suggestion_type: string
          temperature: number
          user_feedback: string | null
          weather_condition: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_task_id?: string | null
          feedback_note?: string | null
          id?: string
          impact_score?: number | null
          location: string
          reasoning: string
          suggestion_text: string
          suggestion_type: string
          temperature: number
          user_feedback?: string | null
          weather_condition: string
        }
        Update: {
          created_at?: string
          created_task_id?: string | null
          feedback_note?: string | null
          id?: string
          impact_score?: number | null
          location?: string
          reasoning?: string
          suggestion_text?: string
          suggestion_type?: string
          temperature?: number
          user_feedback?: string | null
          weather_condition?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_suggestions_created_task_id_fkey"
            columns: ["created_task_id"]
            isOneToOne: false
            referencedRelation: "foh_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      application_status_log: {
        Row: {
          action_type: string
          application_id: string
          changed_by: string | null
          created_at: string
          id: string
          new_status: string
          notes: string | null
          previous_status: string | null
        }
        ComputedFields: never
        Insert: {
          action_type: string
          application_id: string
          changed_by?: string | null
          created_at?: string
          id?: string
          new_status: string
          notes?: string | null
          previous_status?: string | null
        }
        Update: {
          action_type?: string
          application_id?: string
          changed_by?: string | null
          created_at?: string
          id?: string
          new_status?: string
          notes?: string | null
          previous_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "application_status_log_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      applications: {
        Row: {
          candidate_id: string
          contract_signed: boolean
          created_at: string
          created_by: string | null
          house_rules_sent: boolean
          housing_arranged: boolean
          housing_required: boolean
          id: string
          last_contact_at: string | null
          next_action_at: string | null
          next_action_type: string | null
          onboarding_docs_sent: boolean
          owner_user_id: string | null
          position: string
          priority: number
          season: string | null
          source: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["application_status"]
          target_location: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          candidate_id: string
          contract_signed?: boolean
          created_at?: string
          created_by?: string | null
          house_rules_sent?: boolean
          housing_arranged?: boolean
          housing_required?: boolean
          id?: string
          last_contact_at?: string | null
          next_action_at?: string | null
          next_action_type?: string | null
          onboarding_docs_sent?: boolean
          owner_user_id?: string | null
          position: string
          priority?: number
          season?: string | null
          source?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          target_location?: string | null
          updated_at?: string
        }
        Update: {
          candidate_id?: string
          contract_signed?: boolean
          created_at?: string
          created_by?: string | null
          house_rules_sent?: boolean
          housing_arranged?: boolean
          housing_required?: boolean
          id?: string
          last_contact_at?: string | null
          next_action_at?: string | null
          next_action_type?: string | null
          onboarding_docs_sent?: boolean
          owner_user_id?: string | null
          position?: string
          priority?: number
          season?: string | null
          source?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          target_location?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "applications_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
        ]
      }
      artikel_aliassen: {
        Row: {
          alias: string
          alias_norm: string
          artikel_id: string
          bron: string
          created_at: string
          deleted_at: string | null
          gebruik_aantal: number
          id: string
          laatst_gebruikt: string | null
          leverancier_id: string | null
          updated_at: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          alias: string
          alias_norm: string
          artikel_id: string
          bron?: string
          created_at?: string
          deleted_at?: string | null
          gebruik_aantal?: number
          id?: string
          laatst_gebruikt?: string | null
          leverancier_id?: string | null
          updated_at?: string
          vestiging: string
        }
        Update: {
          alias?: string
          alias_norm?: string
          artikel_id?: string
          bron?: string
          created_at?: string
          deleted_at?: string | null
          gebruik_aantal?: number
          id?: string
          laatst_gebruikt?: string | null
          leverancier_id?: string | null
          updated_at?: string
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "artikel_aliassen_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "artikel_aliassen_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "artikel_aliassen_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      artikel_eenheden: {
        Row: {
          artikel_id: string
          created_at: string
          deleted_at: string | null
          eenheid_id: string
          factor_naar_basis: number
          id: string
          is_inkoop: boolean
          is_keuken: boolean
          rendement_pct: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          artikel_id: string
          created_at?: string
          deleted_at?: string | null
          eenheid_id: string
          factor_naar_basis?: number
          id?: string
          is_inkoop?: boolean
          is_keuken?: boolean
          rendement_pct?: number | null
          updated_at?: string
        }
        Update: {
          artikel_id?: string
          created_at?: string
          deleted_at?: string | null
          eenheid_id?: string
          factor_naar_basis?: number
          id?: string
          is_inkoop?: boolean
          is_keuken?: boolean
          rendement_pct?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "artikel_eenheden_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "artikel_eenheden_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "artikel_eenheden_eenheid_id_fkey"
            columns: ["eenheid_id"]
            isOneToOne: false
            referencedRelation: "eenheden"
            referencedColumns: ["id"]
          },
        ]
      }
      artikel_locaties: {
        Row: {
          aanvul_bron: string
          artikel_id: string
          bron_vestiging: string | null
          created_at: string
          deleted_at: string | null
          id: string
          is_actief: boolean
          max_voorraad: number
          min_voorraad: number
          opslag_locatie: string | null
          tel_volgorde: number
          updated_at: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          aanvul_bron?: string
          artikel_id: string
          bron_vestiging?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_actief?: boolean
          max_voorraad?: number
          min_voorraad?: number
          opslag_locatie?: string | null
          tel_volgorde?: number
          updated_at?: string
          vestiging: string
        }
        Update: {
          aanvul_bron?: string
          artikel_id?: string
          bron_vestiging?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_actief?: boolean
          max_voorraad?: number
          min_voorraad?: number
          opslag_locatie?: string | null
          tel_volgorde?: number
          updated_at?: string
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "ingredient_locaties_ingredient_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ingredient_locaties_ingredient_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
        ]
      }
      artikel_vormen: {
        Row: {
          artikel_id: string
          artikelnummer: string | null
          created_at: string
          deleted_at: string | null
          ean: string | null
          eenheid: string
          geblokkeerd: boolean
          geblokkeerd_reden: string | null
          id: string
          inhoud_basis: number | null
          inhoud_bron: string | null
          inhoud_eenheid: string | null
          inhoud_gecontroleerd_op: string | null
          is_standaard: boolean
          keer_besteld: number
          laatst_besteld: string | null
          leverancier_id: string | null
          prijs: number | null
          prijs_bron: string | null
          prijs_datum: string | null
          prijs_is_indicatie: boolean
          updated_at: string
          variant_code: string | null
          vestiging: string
          vorm: string
        }
        ComputedFields: never
        Insert: {
          artikel_id: string
          artikelnummer?: string | null
          created_at?: string
          deleted_at?: string | null
          ean?: string | null
          eenheid: string
          geblokkeerd?: boolean
          geblokkeerd_reden?: string | null
          id?: string
          inhoud_basis?: number | null
          inhoud_bron?: string | null
          inhoud_eenheid?: string | null
          inhoud_gecontroleerd_op?: string | null
          is_standaard?: boolean
          keer_besteld?: number
          laatst_besteld?: string | null
          leverancier_id?: string | null
          prijs?: number | null
          prijs_bron?: string | null
          prijs_datum?: string | null
          prijs_is_indicatie?: boolean
          updated_at?: string
          variant_code?: string | null
          vestiging: string
          vorm: string
        }
        Update: {
          artikel_id?: string
          artikelnummer?: string | null
          created_at?: string
          deleted_at?: string | null
          ean?: string | null
          eenheid?: string
          geblokkeerd?: boolean
          geblokkeerd_reden?: string | null
          id?: string
          inhoud_basis?: number | null
          inhoud_bron?: string | null
          inhoud_eenheid?: string | null
          inhoud_gecontroleerd_op?: string | null
          is_standaard?: boolean
          keer_besteld?: number
          laatst_besteld?: string | null
          leverancier_id?: string | null
          prijs?: number | null
          prijs_bron?: string | null
          prijs_datum?: string | null
          prijs_is_indicatie?: boolean
          updated_at?: string
          variant_code?: string | null
          vestiging?: string
          vorm?: string
        }
        Relationships: [
          {
            foreignKeyName: "artikel_vormen_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "artikel_vormen_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "artikel_vormen_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      artikelen: {
        Row: {
          allergenen: Database["public"]["Enums"]["allergen"][]
          allergenen_bijgewerkt_op: string | null
          allergenen_bron: string | null
          allergenen_sporen: Database["public"]["Enums"]["allergen"][]
          allergenen_status: string
          basis_eenheid_id: string | null
          categorie: string | null
          created_at: string
          deleted_at: string | null
          id: string
          is_voorraad_artikel: boolean
          naam: string
          recept_id: string | null
          soort: string
          status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allergenen?: Database["public"]["Enums"]["allergen"][]
          allergenen_bijgewerkt_op?: string | null
          allergenen_bron?: string | null
          allergenen_sporen?: Database["public"]["Enums"]["allergen"][]
          allergenen_status?: string
          basis_eenheid_id?: string | null
          categorie?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_voorraad_artikel?: boolean
          naam: string
          recept_id?: string | null
          soort?: string
          status?: string | null
          updated_at?: string
        }
        Update: {
          allergenen?: Database["public"]["Enums"]["allergen"][]
          allergenen_bijgewerkt_op?: string | null
          allergenen_bron?: string | null
          allergenen_sporen?: Database["public"]["Enums"]["allergen"][]
          allergenen_status?: string
          basis_eenheid_id?: string | null
          categorie?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_voorraad_artikel?: boolean
          naam?: string
          recept_id?: string | null
          soort?: string
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "artikelen_basis_eenheid_id_fkey"
            columns: ["basis_eenheid_id"]
            isOneToOne: false
            referencedRelation: "eenheden"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "artikelen_recept_id_fkey"
            columns: ["recept_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "artikelen_recept_id_fkey"
            columns: ["recept_id"]
            isOneToOne: false
            referencedRelation: "v_recept_allergenen"
            referencedColumns: ["recept_id"]
          },
        ]
      }
      bain_marie_bakken: {
        Row: {
          actief: boolean
          artikel_id: string | null
          created_at: string
          created_by: string | null
          houdbaarheid_dagen: number
          id: string
          ontdooid_datum: string | null
          product: string
          product_naam: string
          reden: string
          start_datum: string
          updated_at: string
          vestiging: string
          weggegooid_op: string | null
        }
        ComputedFields: never
        Insert: {
          actief?: boolean
          artikel_id?: string | null
          created_at?: string
          created_by?: string | null
          houdbaarheid_dagen?: number
          id?: string
          ontdooid_datum?: string | null
          product: string
          product_naam: string
          reden?: string
          start_datum: string
          updated_at?: string
          vestiging?: string
          weggegooid_op?: string | null
        }
        Update: {
          actief?: boolean
          artikel_id?: string | null
          created_at?: string
          created_by?: string | null
          houdbaarheid_dagen?: number
          id?: string
          ontdooid_datum?: string | null
          product?: string
          product_naam?: string
          reden?: string
          start_datum?: string
          updated_at?: string
          vestiging?: string
          weggegooid_op?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bain_marie_bakken_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bain_marie_bakken_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
        ]
      }
      bestel_advies: {
        Row: {
          artikel: string
          artikel_id: string | null
          artikel_vorm_id: string | null
          created_at: string
          datum: string
          eenheid: string | null
          hoeveelheid: number
          id: string
          leverancier: string | null
          leverancier_id: string | null
          leverdag: string
          onzeker: boolean | null
          op_bord_regel_id: string | null
          reden: string | null
          updated_at: string
          verwacht_verbruik: number | null
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          artikel: string
          artikel_id?: string | null
          artikel_vorm_id?: string | null
          created_at?: string
          datum: string
          eenheid?: string | null
          hoeveelheid?: number
          id?: string
          leverancier?: string | null
          leverancier_id?: string | null
          leverdag: string
          onzeker?: boolean | null
          op_bord_regel_id?: string | null
          reden?: string | null
          updated_at?: string
          verwacht_verbruik?: number | null
          vestiging: string
        }
        Update: {
          artikel?: string
          artikel_id?: string | null
          artikel_vorm_id?: string | null
          created_at?: string
          datum?: string
          eenheid?: string | null
          hoeveelheid?: number
          id?: string
          leverancier?: string | null
          leverancier_id?: string | null
          leverdag?: string
          onzeker?: boolean | null
          op_bord_regel_id?: string | null
          reden?: string | null
          updated_at?: string
          verwacht_verbruik?: number | null
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "bestel_advies_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_advies_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_advies_artikel_vorm_id_fkey"
            columns: ["artikel_vorm_id"]
            isOneToOne: false
            referencedRelation: "artikel_vormen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_advies_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      bestel_historie_import: {
        Row: {
          aantal: number
          artikel_id: string | null
          artikel_naam_ruw: string
          besteldatum: string
          bonrol_flag: boolean
          bron: string | null
          eenheid_ruw: string | null
          extern_ordernummer: string | null
          geimporteerd_op: string
          id: string
          leverancier_id: string | null
          leverancier_naam_ruw: string
          prijs: number | null
          verpakking_ruw: string | null
          verwerkt: boolean
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          aantal: number
          artikel_id?: string | null
          artikel_naam_ruw: string
          besteldatum: string
          bonrol_flag?: boolean
          bron?: string | null
          eenheid_ruw?: string | null
          extern_ordernummer?: string | null
          geimporteerd_op?: string
          id?: string
          leverancier_id?: string | null
          leverancier_naam_ruw: string
          prijs?: number | null
          verpakking_ruw?: string | null
          verwerkt?: boolean
          vestiging: string
        }
        Update: {
          aantal?: number
          artikel_id?: string | null
          artikel_naam_ruw?: string
          besteldatum?: string
          bonrol_flag?: boolean
          bron?: string | null
          eenheid_ruw?: string | null
          extern_ordernummer?: string | null
          geimporteerd_op?: string
          id?: string
          leverancier_id?: string | null
          leverancier_naam_ruw?: string
          prijs?: number | null
          verpakking_ruw?: string | null
          verwerkt?: boolean
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "bestel_historie_import_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_historie_import_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_historie_import_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      bestel_signalen: {
        Row: {
          aantal: number
          artikel_id: string | null
          artikel_vorm_id: string | null
          basis_eenheid: string | null
          besteld_door: string | null
          besteld_op: string | null
          besteld_via: string | null
          bestelreferentie: string | null
          bron: string
          created_at: string
          deactivatie_reden: string | null
          eenheid: string
          eenheid_controleren: boolean
          gedeactiveerd_op: string | null
          geleverd_door: string | null
          geleverd_op: string | null
          gemeld_door: string | null
          id: string
          inhoud_per_verpakking: number | null
          inhoud_vastgelegd_op: string | null
          leverancier_id: string | null
          levering_opmerking: string | null
          levering_status: string | null
          match_zekerheid: number | null
          naam: string
          notitie: string | null
          restant_van: string | null
          status: string
          totaal_basis: number | null
          updated_at: string
          verwachte_levering: string | null
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          aantal?: number
          artikel_id?: string | null
          artikel_vorm_id?: string | null
          basis_eenheid?: string | null
          besteld_door?: string | null
          besteld_op?: string | null
          besteld_via?: string | null
          bestelreferentie?: string | null
          bron?: string
          created_at?: string
          deactivatie_reden?: string | null
          eenheid?: string
          eenheid_controleren?: boolean
          gedeactiveerd_op?: string | null
          geleverd_door?: string | null
          geleverd_op?: string | null
          gemeld_door?: string | null
          id?: string
          inhoud_per_verpakking?: number | null
          inhoud_vastgelegd_op?: string | null
          leverancier_id?: string | null
          levering_opmerking?: string | null
          levering_status?: string | null
          match_zekerheid?: number | null
          naam: string
          notitie?: string | null
          restant_van?: string | null
          status?: string
          totaal_basis?: number | null
          updated_at?: string
          verwachte_levering?: string | null
          vestiging: string
        }
        Update: {
          aantal?: number
          artikel_id?: string | null
          artikel_vorm_id?: string | null
          basis_eenheid?: string | null
          besteld_door?: string | null
          besteld_op?: string | null
          besteld_via?: string | null
          bestelreferentie?: string | null
          bron?: string
          created_at?: string
          deactivatie_reden?: string | null
          eenheid?: string
          eenheid_controleren?: boolean
          gedeactiveerd_op?: string | null
          geleverd_door?: string | null
          geleverd_op?: string | null
          gemeld_door?: string | null
          id?: string
          inhoud_per_verpakking?: number | null
          inhoud_vastgelegd_op?: string | null
          leverancier_id?: string | null
          levering_opmerking?: string | null
          levering_status?: string | null
          match_zekerheid?: number | null
          naam?: string
          notitie?: string | null
          restant_van?: string | null
          status?: string
          totaal_basis?: number | null
          updated_at?: string
          verwachte_levering?: string | null
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "bestel_signalen_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_signalen_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_signalen_artikel_vorm_id_fkey"
            columns: ["artikel_vorm_id"]
            isOneToOne: false
            referencedRelation: "artikel_vormen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_signalen_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_signalen_restant_van_fkey"
            columns: ["restant_van"]
            isOneToOne: false
            referencedRelation: "bestel_signalen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_signalen_restant_van_fkey"
            columns: ["restant_van"]
            isOneToOne: false
            referencedRelation: "v_bord_regel_bestel"
            referencedColumns: ["id"]
          },
        ]
      }
      bord_vorm_auto: {
        Row: {
          aangeroepen_door: string | null
          artikel_bron: string
          artikel_id: string | null
          artikel_vorm_id: string | null
          bewijs: Json | null
          bordregel_id: string
          bron: string
          created_at: string
          gecontroleerd_door: string | null
          gecontroleerd_op: string | null
          id: string
          leverancier_id: string | null
          reden: string | null
          ter_controle: boolean
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          aangeroepen_door?: string | null
          artikel_bron: string
          artikel_id?: string | null
          artikel_vorm_id?: string | null
          bewijs?: Json | null
          bordregel_id: string
          bron: string
          created_at?: string
          gecontroleerd_door?: string | null
          gecontroleerd_op?: string | null
          id?: string
          leverancier_id?: string | null
          reden?: string | null
          ter_controle?: boolean
          vestiging: string
        }
        Update: {
          aangeroepen_door?: string | null
          artikel_bron?: string
          artikel_id?: string | null
          artikel_vorm_id?: string | null
          bewijs?: Json | null
          bordregel_id?: string
          bron?: string
          created_at?: string
          gecontroleerd_door?: string | null
          gecontroleerd_op?: string | null
          id?: string
          leverancier_id?: string | null
          reden?: string | null
          ter_controle?: boolean
          vestiging?: string
        }
        Relationships: []
      }
      bot_audit_log: {
        Row: {
          aanroeper_ip: string | null
          actie: string
          bestel_signaal_ids: string[]
          id: string
          resultaat: NonNullable<Json>
          succes: boolean
          tijdstip: string
          vestiging: string | null
        }
        ComputedFields: never
        Insert: {
          aanroeper_ip?: string | null
          actie: string
          bestel_signaal_ids?: string[]
          id?: string
          resultaat: NonNullable<Json>
          succes: boolean
          tijdstip?: string
          vestiging?: string | null
        }
        Update: {
          aanroeper_ip?: string | null
          actie?: string
          bestel_signaal_ids?: string[]
          id?: string
          resultaat?: NonNullable<Json>
          succes?: boolean
          tijdstip?: string
          vestiging?: string | null
        }
        Relationships: []
      }
      bot_instellingen: {
        Row: {
          sleutel: string
          updated_at: string
          waarde: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          sleutel: string
          updated_at?: string
          waarde: NonNullable<Json>
        }
        Update: {
          sleutel?: string
          updated_at?: string
          waarde?: NonNullable<Json>
        }
        Relationships: []
      }
      candidates: {
        Row: {
          created_at: string
          cv_url: string | null
          date_of_birth: string | null
          email: string | null
          first_name: string
          id: string
          last_name: string
          nationality: string | null
          notes: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cv_url?: string | null
          date_of_birth?: string | null
          email?: string | null
          first_name: string
          id?: string
          last_name: string
          nationality?: string | null
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          cv_url?: string | null
          date_of_birth?: string | null
          email?: string | null
          first_name?: string
          id?: string
          last_name?: string
          nationality?: string | null
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      cijfers_instellingen: {
        Row: {
          loon_pct_doel: number
          loze_uren_marge_pp: number
          service_uur_eind: number
          service_uur_start: number
          updated_at: string
          uurloon_allin: number | null
          vestiging: string
          wg_lasten_factor: number
        }
        ComputedFields: never
        Insert: {
          loon_pct_doel?: number
          loze_uren_marge_pp?: number
          service_uur_eind?: number
          service_uur_start?: number
          updated_at?: string
          uurloon_allin?: number | null
          vestiging: string
          wg_lasten_factor?: number
        }
        Update: {
          loon_pct_doel?: number
          loze_uren_marge_pp?: number
          service_uur_eind?: number
          service_uur_start?: number
          updated_at?: string
          uurloon_allin?: number | null
          vestiging?: string
          wg_lasten_factor?: number
        }
        Relationships: []
      }
      dag_beleving: {
        Row: {
          created_at: string
          created_by: string | null
          date: string
          diner: string | null
          id: string
          location: string
          lunch: string | null
          notitie: string | null
          ontbijt: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          date: string
          diner?: string | null
          id?: string
          location: string
          lunch?: string | null
          notitie?: string | null
          ontbijt?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          date?: string
          diner?: string | null
          id?: string
          location?: string
          lunch?: string | null
          notitie?: string | null
          ontbijt?: string | null
        }
        Relationships: []
      }
      document_templates: {
        Row: {
          accommodation_id: string | null
          content: string
          created_at: string
          id: string
          is_active: boolean
          location: string | null
          name: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accommodation_id?: string | null
          content: string
          created_at?: string
          id?: string
          is_active?: boolean
          location?: string | null
          name: string
          type: string
          updated_at?: string
        }
        Update: {
          accommodation_id?: string | null
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean
          location?: string | null
          name?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_templates_accommodation_id_fkey"
            columns: ["accommodation_id"]
            isOneToOne: false
            referencedRelation: "accommodation_occupancy"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_templates_accommodation_id_fkey"
            columns: ["accommodation_id"]
            isOneToOne: false
            referencedRelation: "accommodations"
            referencedColumns: ["id"]
          },
        ]
      }
      drank_bar_checkt: {
        Row: {
          bron: string | null
          created_at: string
          id: string
          lightspeed_product_id: string | null
          onderwerp: string
          status: string
          vestiging: string
          vraag: string
        }
        ComputedFields: never
        Insert: {
          bron?: string | null
          created_at?: string
          id?: string
          lightspeed_product_id?: string | null
          onderwerp: string
          status?: string
          vestiging: string
          vraag: string
        }
        Update: {
          bron?: string | null
          created_at?: string
          id?: string
          lightspeed_product_id?: string | null
          onderwerp?: string
          status?: string
          vestiging?: string
          vraag?: string
        }
        Relationships: []
      }
      drank_koffie_verdeling: {
        Row: {
          aandeel: number
          bijgewerkt_op: string
          reden: string
          voorraad_artikel_id: string
        }
        ComputedFields: never
        Insert: {
          aandeel: number
          bijgewerkt_op?: string
          reden: string
          voorraad_artikel_id: string
        }
        Update: {
          aandeel?: number
          bijgewerkt_op?: string
          reden?: string
          voorraad_artikel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drank_koffie_verdeling_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: true
            referencedRelation: "v_voorraad_stand"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drank_koffie_verdeling_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: true
            referencedRelation: "voorraad_artikel"
            referencedColumns: ["id"]
          },
        ]
      }
      drukte_kalender: {
        Row: {
          bron: string
          created_at: string
          datum: string
          factor: number | null
          id: string
          reden: string | null
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          bron: string
          created_at?: string
          datum: string
          factor?: number | null
          id?: string
          reden?: string | null
          vestiging: string
        }
        Update: {
          bron?: string
          created_at?: string
          datum?: string
          factor?: number | null
          id?: string
          reden?: string | null
          vestiging?: string
        }
        Relationships: []
      }
      eenheden: {
        Row: {
          basis_code: string
          code: string
          created_at: string
          deleted_at: string | null
          factor_naar_basis: number
          id: string
          naam: string
          soort: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          basis_code: string
          code: string
          created_at?: string
          deleted_at?: string | null
          factor_naar_basis?: number
          id?: string
          naam: string
          soort: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          basis_code?: string
          code?: string
          created_at?: string
          deleted_at?: string | null
          factor_naar_basis?: number
          id?: string
          naam?: string
          soort?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      eitje_connection: {
        Row: {
          created_at: string
          id: string
          laatste_fout: string | null
          laatste_sync_op: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          laatste_fout?: string | null
          laatste_sync_op?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          laatste_fout?: string | null
          laatste_sync_op?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      eitje_environments: {
        Row: {
          created_at: string
          eitje_environment_id: string
          eitje_naam: string | null
          id: string
          updated_at: string
          vestiging: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          eitje_environment_id: string
          eitje_naam?: string | null
          id?: string
          updated_at?: string
          vestiging?: string | null
        }
        Update: {
          created_at?: string
          eitje_environment_id?: string
          eitje_naam?: string | null
          id?: string
          updated_at?: string
          vestiging?: string | null
        }
        Relationships: []
      }
      eitje_teams: {
        Row: {
          created_at: string
          environment_id: number | null
          id: string
          naam: string
          updated_at: string
          vestiging: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          environment_id?: number | null
          id: string
          naam: string
          updated_at?: string
          vestiging?: string | null
        }
        Update: {
          created_at?: string
          environment_id?: number | null
          id?: string
          naam?: string
          updated_at?: string
          vestiging?: string | null
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      employee_documents: {
        Row: {
          created_at: string | null
          expires_at: string | null
          file_name: string
          file_url: string
          id: string
          type: string
          uploaded_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          expires_at?: string | null
          file_name: string
          file_url: string
          id?: string
          type: string
          uploaded_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          expires_at?: string | null
          file_name?: string
          file_url?: string
          id?: string
          type?: string
          uploaded_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      externe_bestelling_log: {
        Row: {
          bestelling_id: string
          created_at: string
          door: string | null
          id: number
          naar_status: string
          reden: string | null
          van_status: string | null
        }
        ComputedFields: never
        Insert: {
          bestelling_id: string
          created_at?: string
          door?: string | null
          id?: never
          naar_status: string
          reden?: string | null
          van_status?: string | null
        }
        Update: {
          bestelling_id?: string
          created_at?: string
          door?: string | null
          id?: never
          naar_status?: string
          reden?: string | null
          van_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "externe_bestelling_log_bestelling_id_fkey"
            columns: ["bestelling_id"]
            isOneToOne: false
            referencedRelation: "externe_bestellingen"
            referencedColumns: ["id"]
          },
        ]
      }
      externe_bestelling_poging: {
        Row: {
          antwoord: string | null
          bestelling_id: string
          gestart_op: string
          http_status: number | null
          id: string
          klaar_op: string | null
          soort: string
          uitkomst: string
          versie: number
        }
        ComputedFields: never
        Insert: {
          antwoord?: string | null
          bestelling_id: string
          gestart_op?: string
          http_status?: number | null
          id?: string
          klaar_op?: string | null
          soort: string
          uitkomst?: string
          versie: number
        }
        Update: {
          antwoord?: string | null
          bestelling_id?: string
          gestart_op?: string
          http_status?: number | null
          id?: string
          klaar_op?: string | null
          soort?: string
          uitkomst?: string
          versie?: number
        }
        Relationships: [
          {
            foreignKeyName: "externe_bestelling_poging_bestelling_id_fkey"
            columns: ["bestelling_id"]
            isOneToOne: false
            referencedRelation: "externe_bestellingen"
            referencedColumns: ["id"]
          },
        ]
      }
      externe_bestellingen: {
        Row: {
          bezorgkosten_cent: number
          bezorgtijd: string | null
          bron: string
          created_at: string
          extern_id: string
          fooi_cent: number
          id: string
          invoer: NonNullable<Json>
          korting: Json | null
          lightspeed_klant_id: string | null
          lightspeed_order_id: string | null
          merchant_id: string
          modus: string
          ophaaltijd: string
          orderbericht: Json | null
          reden: string | null
          referentie: string
          regels: Json | null
          restaurant_cent: number
          status: string
          updated_at: string
          versie: number
          vestiging: string
          vingerafdruk: string
          vrijgegeven_door: string | null
        }
        ComputedFields: never
        Insert: {
          bezorgkosten_cent?: number
          bezorgtijd?: string | null
          bron?: string
          created_at?: string
          extern_id: string
          fooi_cent?: number
          id?: string
          invoer: NonNullable<Json>
          korting?: Json | null
          lightspeed_klant_id?: string | null
          lightspeed_order_id?: string | null
          merchant_id: string
          modus: string
          ophaaltijd: string
          orderbericht?: Json | null
          reden?: string | null
          referentie: string
          regels?: Json | null
          restaurant_cent: number
          status: string
          updated_at?: string
          versie?: number
          vestiging: string
          vingerafdruk: string
          vrijgegeven_door?: string | null
        }
        Update: {
          bezorgkosten_cent?: number
          bezorgtijd?: string | null
          bron?: string
          created_at?: string
          extern_id?: string
          fooi_cent?: number
          id?: string
          invoer?: NonNullable<Json>
          korting?: Json | null
          lightspeed_klant_id?: string | null
          lightspeed_order_id?: string | null
          merchant_id?: string
          modus?: string
          ophaaltijd?: string
          orderbericht?: Json | null
          reden?: string | null
          referentie?: string
          regels?: Json | null
          restaurant_cent?: number
          status?: string
          updated_at?: string
          versie?: number
          vestiging?: string
          vingerafdruk?: string
          vrijgegeven_door?: string | null
        }
        Relationships: []
      }
      externe_kassa_config: {
        Row: {
          lightspeed_betaalwijze_id: string | null
          lightspeed_betaalwijze_type_id: string | null
          lightspeed_company_id: string | null
          lightspeed_klant_id: string | null
          merchant_id: string
          order_route: string
          updated_at: string
          venster_minuten: number
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          lightspeed_betaalwijze_id?: string | null
          lightspeed_betaalwijze_type_id?: string | null
          lightspeed_company_id?: string | null
          lightspeed_klant_id?: string | null
          merchant_id: string
          order_route?: string
          updated_at?: string
          venster_minuten?: number
          vestiging: string
        }
        Update: {
          lightspeed_betaalwijze_id?: string | null
          lightspeed_betaalwijze_type_id?: string | null
          lightspeed_company_id?: string | null
          lightspeed_klant_id?: string | null
          merchant_id?: string
          order_route?: string
          updated_at?: string
          venster_minuten?: number
          vestiging?: string
        }
        Relationships: []
      }
      externe_klant_koppeling: {
        Row: {
          aanmaak_op: string | null
          achternaam: string
          created_at: string
          email: string
          id: string
          klantcode: string | null
          lightspeed_klant_id: string | null
          status: string
          updated_at: string
          vestiging: string
          voornaam: string
          vorige_status: string | null
        }
        ComputedFields: never
        Insert: {
          aanmaak_op?: string | null
          achternaam: string
          created_at?: string
          email: string
          id?: string
          klantcode?: string | null
          lightspeed_klant_id?: string | null
          status: string
          updated_at?: string
          vestiging: string
          voornaam: string
          vorige_status?: string | null
        }
        Update: {
          aanmaak_op?: string | null
          achternaam?: string
          created_at?: string
          email?: string
          id?: string
          klantcode?: string | null
          lightspeed_klant_id?: string | null
          status?: string
          updated_at?: string
          vestiging?: string
          voornaam?: string
          vorige_status?: string | null
        }
        Relationships: []
      }
      externe_product_koppeling: {
        Row: {
          actief: boolean
          created_at: string
          externe_code: string
          id: string
          keuze_toeslag_cent: number | null
          keuze_verplicht: boolean
          lightspeed_plu: string | null
          lightspeed_product_id: string
          naam: string
          prijs_cent: number
          soort: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          actief?: boolean
          created_at?: string
          externe_code: string
          id?: string
          keuze_toeslag_cent?: number | null
          keuze_verplicht?: boolean
          lightspeed_plu?: string | null
          lightspeed_product_id: string
          naam: string
          prijs_cent: number
          soort?: string
          vestiging: string
        }
        Update: {
          actief?: boolean
          created_at?: string
          externe_code?: string
          id?: string
          keuze_toeslag_cent?: number | null
          keuze_verplicht?: boolean
          lightspeed_plu?: string | null
          lightspeed_product_id?: string
          naam?: string
          prijs_cent?: number
          soort?: string
          vestiging?: string
        }
        Relationships: []
      }
      fase2_vlag: {
        Row: {
          aan: boolean
          aan_vanaf: string | null
          gewijzigd_door: string | null
          gewijzigd_op: string
          notitie: string | null
          vestiging: string
          vlag: string
        }
        ComputedFields: never
        Insert: {
          aan?: boolean
          aan_vanaf?: string | null
          gewijzigd_door?: string | null
          gewijzigd_op?: string
          notitie?: string | null
          vestiging: string
          vlag: string
        }
        Update: {
          aan?: boolean
          aan_vanaf?: string | null
          gewijzigd_door?: string | null
          gewijzigd_op?: string
          notitie?: string | null
          vestiging?: string
          vlag?: string
        }
        Relationships: []
      }
      foh_category_order: {
        Row: {
          category: string
          category_en: string | null
          created_at: string
          department: string
          id: string
          location: string
          phase: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          category_en?: string | null
          created_at?: string
          department?: string
          id?: string
          location: string
          phase: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category?: string
          category_en?: string | null
          created_at?: string
          department?: string
          id?: string
          location?: string
          phase?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      foh_category_order_backup_west: {
        Row: {
          backup_at: string | null
          category: string | null
          created_at: string | null
          department: string | null
          id: string | null
          location: string | null
          phase: string | null
          sort_order: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          backup_at?: string | null
          category?: string | null
          created_at?: string | null
          department?: string | null
          id?: string | null
          location?: string | null
          phase?: string | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          backup_at?: string | null
          category?: string | null
          created_at?: string | null
          department?: string | null
          id?: string | null
          location?: string | null
          phase?: string | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      foh_daily_templates: {
        Row: {
          bron_sleutel: string | null
          category: string
          created_at: string
          day_of_week: number | null
          department: string
          description: string | null
          description_en: string | null
          description_es: string | null
          estimated_minutes: number | null
          foto_url: string | null
          id: string
          is_active: boolean
          kant: string | null
          kop: string | null
          kop_en: string | null
          kop_es: string | null
          location: string
          markering: string | null
          ouder_sleutel: string | null
          phase: string
          priority: number
          repeat_type: string | null
          sort_order: number | null
          template_name: string
          title: string
          title_en: string | null
          title_es: string | null
        }
        ComputedFields: never
        Insert: {
          bron_sleutel?: string | null
          category?: string
          created_at?: string
          day_of_week?: number | null
          department?: string
          description?: string | null
          description_en?: string | null
          description_es?: string | null
          estimated_minutes?: number | null
          foto_url?: string | null
          id?: string
          is_active?: boolean
          kant?: string | null
          kop?: string | null
          kop_en?: string | null
          kop_es?: string | null
          location: string
          markering?: string | null
          ouder_sleutel?: string | null
          phase: string
          priority?: number
          repeat_type?: string | null
          sort_order?: number | null
          template_name?: string
          title: string
          title_en?: string | null
          title_es?: string | null
        }
        Update: {
          bron_sleutel?: string | null
          category?: string
          created_at?: string
          day_of_week?: number | null
          department?: string
          description?: string | null
          description_en?: string | null
          description_es?: string | null
          estimated_minutes?: number | null
          foto_url?: string | null
          id?: string
          is_active?: boolean
          kant?: string | null
          kop?: string | null
          kop_en?: string | null
          kop_es?: string | null
          location?: string
          markering?: string | null
          ouder_sleutel?: string | null
          phase?: string
          priority?: number
          repeat_type?: string | null
          sort_order?: number | null
          template_name?: string
          title?: string
          title_en?: string | null
          title_es?: string | null
        }
        Relationships: []
      }
      foh_employees: {
        Row: {
          afdeling: string
          archived: boolean
          created_at: string
          id: string
          location: string
          name: string
        }
        ComputedFields: never
        Insert: {
          afdeling?: string
          archived?: boolean
          created_at?: string
          id?: string
          location: string
          name: string
        }
        Update: {
          afdeling?: string
          archived?: boolean
          created_at?: string
          id?: string
          location?: string
          name?: string
        }
        Relationships: []
      }
      foh_tasks: {
        Row: {
          archived: boolean
          assigned_employee_id: string | null
          bron_sleutel: string | null
          category: string
          completed: boolean
          completed_at: string | null
          completed_by: string | null
          created_at: string
          day_of_week: number | null
          department: string
          description: string | null
          description_en: string | null
          description_es: string | null
          due_date: string
          estimated_minutes: number | null
          foto_url: string | null
          id: string
          kant: string | null
          kop: string | null
          kop_en: string | null
          kop_es: string | null
          location: string
          markering: string | null
          ouder_sleutel: string | null
          phase: string | null
          priority: number
          repeat_type: string | null
          sort_order: number | null
          template_id: string | null
          title: string
          title_en: string | null
          title_es: string | null
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          assigned_employee_id?: string | null
          bron_sleutel?: string | null
          category?: string
          completed?: boolean
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          day_of_week?: number | null
          department?: string
          description?: string | null
          description_en?: string | null
          description_es?: string | null
          due_date: string
          estimated_minutes?: number | null
          foto_url?: string | null
          id?: string
          kant?: string | null
          kop?: string | null
          kop_en?: string | null
          kop_es?: string | null
          location: string
          markering?: string | null
          ouder_sleutel?: string | null
          phase?: string | null
          priority?: number
          repeat_type?: string | null
          sort_order?: number | null
          template_id?: string | null
          title: string
          title_en?: string | null
          title_es?: string | null
        }
        Update: {
          archived?: boolean
          assigned_employee_id?: string | null
          bron_sleutel?: string | null
          category?: string
          completed?: boolean
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          day_of_week?: number | null
          department?: string
          description?: string | null
          description_en?: string | null
          description_es?: string | null
          due_date?: string
          estimated_minutes?: number | null
          foto_url?: string | null
          id?: string
          kant?: string | null
          kop?: string | null
          kop_en?: string | null
          kop_es?: string | null
          location?: string
          markering?: string | null
          ouder_sleutel?: string | null
          phase?: string | null
          priority?: number
          repeat_type?: string | null
          sort_order?: number | null
          template_id?: string | null
          title?: string
          title_en?: string | null
          title_es?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_foh_tasks_employee"
            columns: ["assigned_employee_id"]
            isOneToOne: false
            referencedRelation: "foh_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "foh_tasks_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "foh_daily_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      foh_tasks_archief: {
        Row: {
          archived: boolean
          assigned_employee_id: string | null
          category: string
          completed: boolean
          completed_at: string | null
          completed_by: string | null
          created_at: string
          day_of_week: number | null
          department: string
          description: string | null
          due_date: string
          estimated_minutes: number | null
          foto_url: string | null
          id: string
          location: string
          phase: string | null
          priority: number
          repeat_type: string | null
          sort_order: number | null
          template_id: string | null
          title: string
          verplaatst_op: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          assigned_employee_id?: string | null
          category?: string
          completed?: boolean
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          day_of_week?: number | null
          department?: string
          description?: string | null
          due_date: string
          estimated_minutes?: number | null
          foto_url?: string | null
          id?: string
          location: string
          phase?: string | null
          priority?: number
          repeat_type?: string | null
          sort_order?: number | null
          template_id?: string | null
          title: string
          verplaatst_op?: string
        }
        Update: {
          archived?: boolean
          assigned_employee_id?: string | null
          category?: string
          completed?: boolean
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          day_of_week?: number | null
          department?: string
          description?: string | null
          due_date?: string
          estimated_minutes?: number | null
          foto_url?: string | null
          id?: string
          location?: string
          phase?: string | null
          priority?: number
          repeat_type?: string | null
          sort_order?: number | null
          template_id?: string | null
          title?: string
          verplaatst_op?: string
        }
        Relationships: []
      }
      foodbar_keuken_vertaling_cache: {
        Row: {
          aangevraagd_door: string
          afdeling: string
          created_at: string
          locatie: string
          opnieuw_na: string | null
          pogingen: number
          resultaat: Json | null
          sleutel: string
          status: string
          tekst_tekens: number
          updated_at: string
          veilig_herstel: boolean
        }
        ComputedFields: never
        Insert: {
          aangevraagd_door: string
          afdeling: string
          created_at?: string
          locatie: string
          opnieuw_na?: string | null
          pogingen?: number
          resultaat?: Json | null
          sleutel: string
          status?: string
          tekst_tekens?: number
          updated_at?: string
          veilig_herstel?: boolean
        }
        Update: {
          aangevraagd_door?: string
          afdeling?: string
          created_at?: string
          locatie?: string
          opnieuw_na?: string | null
          pogingen?: number
          resultaat?: Json | null
          sleutel?: string
          status?: string
          tekst_tekens?: number
          updated_at?: string
          veilig_herstel?: boolean
        }
        Relationships: []
      }
      foodbar_keuken_vertaling_kosten: {
        Row: {
          created_at: string
          id: string
          sleutel: string
          tekst_tekens: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          sleutel: string
          tekst_tekens: number
        }
        Update: {
          created_at?: string
          id?: string
          sleutel?: string
          tekst_tekens?: number
        }
        Relationships: []
      }
      gerecht_allergeen_besluit: {
        Row: {
          besluit: string
          bron: string
          bron_url: string | null
          created_at: string
          gecontroleerd_gezet: boolean
          gerecht_id: string
          id: string
          kaart_codes_na: string[] | null
          kaart_codes_voor: string[] | null
          labels_na: string[] | null
          labels_voor: string[] | null
          negeer_horeko_declaratie: boolean
        }
        ComputedFields: never
        Insert: {
          besluit: string
          bron: string
          bron_url?: string | null
          created_at?: string
          gecontroleerd_gezet?: boolean
          gerecht_id: string
          id?: string
          kaart_codes_na?: string[] | null
          kaart_codes_voor?: string[] | null
          labels_na?: string[] | null
          labels_voor?: string[] | null
          negeer_horeko_declaratie?: boolean
        }
        Update: {
          besluit?: string
          bron?: string
          bron_url?: string | null
          created_at?: string
          gecontroleerd_gezet?: boolean
          gerecht_id?: string
          id?: string
          kaart_codes_na?: string[] | null
          kaart_codes_voor?: string[] | null
          labels_na?: string[] | null
          labels_voor?: string[] | null
          negeer_horeko_declaratie?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "gerecht_allergeen_besluit_gerecht_id_fkey"
            columns: ["gerecht_id"]
            isOneToOne: false
            referencedRelation: "gerechten"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gerecht_allergeen_besluit_gerecht_id_fkey"
            columns: ["gerecht_id"]
            isOneToOne: false
            referencedRelation: "v_gerecht_allergenen"
            referencedColumns: ["gerecht_id"]
          },
        ]
      }
      gerecht_kaart_vestiging: {
        Row: {
          bron: string | null
          created_at: string
          gerecht_id: string
          kaart_codes: string[]
          kaart_codes_gedrukt: string[]
          kaart_momenten: string[]
          kaart_naam: string
          kaart_omschrijving: string | null
          kaart_opmerking: string | null
          kaart_rubriek: string | null
          kaart_sleutel: string | null
          prijs: number | null
          prijs_varianten: Json | null
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          bron?: string | null
          created_at?: string
          gerecht_id: string
          kaart_codes?: string[]
          kaart_codes_gedrukt?: string[]
          kaart_momenten?: string[]
          kaart_naam: string
          kaart_omschrijving?: string | null
          kaart_opmerking?: string | null
          kaart_rubriek?: string | null
          kaart_sleutel?: string | null
          prijs?: number | null
          prijs_varianten?: Json | null
          vestiging: string
        }
        Update: {
          bron?: string | null
          created_at?: string
          gerecht_id?: string
          kaart_codes?: string[]
          kaart_codes_gedrukt?: string[]
          kaart_momenten?: string[]
          kaart_naam?: string
          kaart_omschrijving?: string | null
          kaart_opmerking?: string | null
          kaart_rubriek?: string | null
          kaart_sleutel?: string | null
          prijs?: number | null
          prijs_varianten?: Json | null
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "gerecht_kaart_vestiging_gerecht_id_fkey"
            columns: ["gerecht_id"]
            isOneToOne: false
            referencedRelation: "gerechten"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gerecht_kaart_vestiging_gerecht_id_fkey"
            columns: ["gerecht_id"]
            isOneToOne: false
            referencedRelation: "v_gerecht_allergenen"
            referencedColumns: ["gerecht_id"]
          },
        ]
      }
      gerecht_kassa_koppeling: {
        Row: {
          bron: string
          created_at: string
          created_by: string | null
          factor: number | null
          geldig_tot: string | null
          geldig_vanaf: string | null
          gerecht_id: string | null
          id: string
          kassanaam: string | null
          lightspeed_product_id: string
          opmerking: string | null
          updated_at: string
          vestiging: string
          zekerheid: string
        }
        ComputedFields: never
        Insert: {
          bron: string
          created_at?: string
          created_by?: string | null
          factor?: number | null
          geldig_tot?: string | null
          geldig_vanaf?: string | null
          gerecht_id?: string | null
          id?: string
          kassanaam?: string | null
          lightspeed_product_id: string
          opmerking?: string | null
          updated_at?: string
          vestiging: string
          zekerheid?: string
        }
        Update: {
          bron?: string
          created_at?: string
          created_by?: string | null
          factor?: number | null
          geldig_tot?: string | null
          geldig_vanaf?: string | null
          gerecht_id?: string | null
          id?: string
          kassanaam?: string | null
          lightspeed_product_id?: string
          opmerking?: string | null
          updated_at?: string
          vestiging?: string
          zekerheid?: string
        }
        Relationships: [
          {
            foreignKeyName: "gerecht_kassa_koppeling_gerecht_id_fkey"
            columns: ["gerecht_id"]
            isOneToOne: false
            referencedRelation: "gerechten"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gerecht_kassa_koppeling_gerecht_id_fkey"
            columns: ["gerecht_id"]
            isOneToOne: false
            referencedRelation: "v_gerecht_allergenen"
            referencedColumns: ["gerecht_id"]
          },
        ]
      }
      gerechten: {
        Row: {
          categorie: string
          created_at: string
          gecontroleerd: boolean
          groep: string
          horeko_match: string | null
          horeko_recept_key: string | null
          id: string
          is_gearchiveerd: boolean
          kaart_codes: string[]
          kaart_momenten: string[]
          kaart_omschrijving: string | null
          kaart_opmerking: string | null
          kaart_rubriek: string | null
          kaart_sleutel: string | null
          kaart_vestigingen: string[]
          labels: string[]
          naam: string
          notitie: string | null
          op_kaart: boolean
          prijs: number | null
          prijs_varianten: Json | null
          recept_gecontroleerd: boolean
          sort_order: number
          updated_at: string
          vestiging: string | null
        }
        ComputedFields: never
        Insert: {
          categorie?: string
          created_at?: string
          gecontroleerd?: boolean
          groep?: string
          horeko_match?: string | null
          horeko_recept_key?: string | null
          id?: string
          is_gearchiveerd?: boolean
          kaart_codes?: string[]
          kaart_momenten?: string[]
          kaart_omschrijving?: string | null
          kaart_opmerking?: string | null
          kaart_rubriek?: string | null
          kaart_sleutel?: string | null
          kaart_vestigingen?: string[]
          labels?: string[]
          naam: string
          notitie?: string | null
          op_kaart?: boolean
          prijs?: number | null
          prijs_varianten?: Json | null
          recept_gecontroleerd?: boolean
          sort_order?: number
          updated_at?: string
          vestiging?: string | null
        }
        Update: {
          categorie?: string
          created_at?: string
          gecontroleerd?: boolean
          groep?: string
          horeko_match?: string | null
          horeko_recept_key?: string | null
          id?: string
          is_gearchiveerd?: boolean
          kaart_codes?: string[]
          kaart_momenten?: string[]
          kaart_omschrijving?: string | null
          kaart_opmerking?: string | null
          kaart_rubriek?: string | null
          kaart_sleutel?: string | null
          kaart_vestigingen?: string[]
          labels?: string[]
          naam?: string
          notitie?: string | null
          op_kaart?: boolean
          prijs?: number | null
          prijs_varianten?: Json | null
          recept_gecontroleerd?: boolean
          sort_order?: number
          updated_at?: string
          vestiging?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gerechten_horeko_recept_key_fkey"
            columns: ["horeko_recept_key"]
            isOneToOne: false
            referencedRelation: "horeko_recepten"
            referencedColumns: ["horeko_key"]
          },
        ]
      }
      halffabricaat_methodes: {
        Row: {
          created_at: string
          houdbaarheid: number | null
          id: string
          instructie: string | null
          output_eenheid: string
          output_gaat_op_voorraad: boolean
          output_hoeveelheid: number
          productie_leadtime_dagen: number
          recept_id: string
          sort_order: number
          standaard_duur: number
          type: string
          updated_at: string
          visuele_eenheid: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          houdbaarheid?: number | null
          id?: string
          instructie?: string | null
          output_eenheid?: string
          output_gaat_op_voorraad?: boolean
          output_hoeveelheid?: number
          productie_leadtime_dagen?: number
          recept_id: string
          sort_order?: number
          standaard_duur?: number
          type: string
          updated_at?: string
          visuele_eenheid: string
        }
        Update: {
          created_at?: string
          houdbaarheid?: number | null
          id?: string
          instructie?: string | null
          output_eenheid?: string
          output_gaat_op_voorraad?: boolean
          output_hoeveelheid?: number
          productie_leadtime_dagen?: number
          recept_id?: string
          sort_order?: number
          standaard_duur?: number
          type?: string
          updated_at?: string
          visuele_eenheid?: string
        }
        Relationships: [
          {
            foreignKeyName: "halffabricaat_methodes_recept_id_fkey"
            columns: ["recept_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "halffabricaat_methodes_recept_id_fkey"
            columns: ["recept_id"]
            isOneToOne: false
            referencedRelation: "v_recept_allergenen"
            referencedColumns: ["recept_id"]
          },
        ]
      }
      handover_memos: {
        Row: {
          afdeling: string
          created_at: string
          created_by: string
          id: string
          location: string
          message: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          afdeling?: string
          created_at?: string
          created_by: string
          id?: string
          location: string
          message: string
          updated_at?: string
        }
        Update: {
          afdeling?: string
          created_at?: string
          created_by?: string
          id?: string
          location?: string
          message?: string
          updated_at?: string
        }
        Relationships: []
      }
      horeko_artikel_allergenen: {
        Row: {
          allergenen: Database["public"]["Enums"]["allergen"][]
          besteldatum: string | null
          bevat_niet: Database["public"]["Enums"]["allergen"][]
          bijgewerkt_op: string
          bron: string
          bron_detail: string | null
          bron_url: string | null
          horeko_id: number
          onbekend: Database["public"]["Enums"]["allergen"][]
          product_gebruikt: string | null
          sporen: Database["public"]["Enums"]["allergen"][]
          status: string
        }
        ComputedFields: never
        Insert: {
          allergenen?: Database["public"]["Enums"]["allergen"][]
          besteldatum?: string | null
          bevat_niet?: Database["public"]["Enums"]["allergen"][]
          bijgewerkt_op?: string
          bron: string
          bron_detail?: string | null
          bron_url?: string | null
          horeko_id: number
          onbekend?: Database["public"]["Enums"]["allergen"][]
          product_gebruikt?: string | null
          sporen?: Database["public"]["Enums"]["allergen"][]
          status?: string
        }
        Update: {
          allergenen?: Database["public"]["Enums"]["allergen"][]
          besteldatum?: string | null
          bevat_niet?: Database["public"]["Enums"]["allergen"][]
          bijgewerkt_op?: string
          bron?: string
          bron_detail?: string | null
          bron_url?: string | null
          horeko_id?: number
          onbekend?: Database["public"]["Enums"]["allergen"][]
          product_gebruikt?: string | null
          sporen?: Database["public"]["Enums"]["allergen"][]
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "horeko_artikel_allergenen_horeko_id_fkey"
            columns: ["horeko_id"]
            isOneToOne: true
            referencedRelation: "horeko_artikelen"
            referencedColumns: ["horeko_id"]
          },
          {
            foreignKeyName: "horeko_artikel_allergenen_horeko_id_fkey"
            columns: ["horeko_id"]
            isOneToOne: true
            referencedRelation: "v_horeko_artikel_allergenen_effectief"
            referencedColumns: ["horeko_id"]
          },
        ]
      }
      horeko_artikelen: {
        Row: {
          artikel_id: string | null
          basis_eenheid: string | null
          created_at: string | null
          ean: string | null
          horeko_id: number
          in_gebruik: boolean | null
          inhoud_per_product: number | null
          leverancier: string | null
          leverancier_artnr: string | null
          match_methode: string | null
          match_score: number | null
          match_status: string | null
          naam: string
          prijs_per_basis: number | null
          prijs_per_product: number | null
        }
        ComputedFields: never
        Insert: {
          artikel_id?: string | null
          basis_eenheid?: string | null
          created_at?: string | null
          ean?: string | null
          horeko_id: number
          in_gebruik?: boolean | null
          inhoud_per_product?: number | null
          leverancier?: string | null
          leverancier_artnr?: string | null
          match_methode?: string | null
          match_score?: number | null
          match_status?: string | null
          naam: string
          prijs_per_basis?: number | null
          prijs_per_product?: number | null
        }
        Update: {
          artikel_id?: string | null
          basis_eenheid?: string | null
          created_at?: string | null
          ean?: string | null
          horeko_id?: number
          in_gebruik?: boolean | null
          inhoud_per_product?: number | null
          leverancier?: string | null
          leverancier_artnr?: string | null
          match_methode?: string | null
          match_score?: number | null
          match_status?: string | null
          naam?: string
          prijs_per_basis?: number | null
          prijs_per_product?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "horeko_artikelen_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "horeko_artikelen_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
        ]
      }
      horeko_gerecht_verbruik: {
        Row: {
          artikel_id: string | null
          eenheid: string | null
          gerecht_key: string
          hoeveelheid_per_portie: number
          horeko_artikel_id: number
          kosten_per_portie: number | null
        }
        ComputedFields: never
        Insert: {
          artikel_id?: string | null
          eenheid?: string | null
          gerecht_key: string
          hoeveelheid_per_portie: number
          horeko_artikel_id: number
          kosten_per_portie?: number | null
        }
        Update: {
          artikel_id?: string | null
          eenheid?: string | null
          gerecht_key?: string
          hoeveelheid_per_portie?: number
          horeko_artikel_id?: number
          kosten_per_portie?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "horeko_gerecht_verbruik_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "horeko_gerecht_verbruik_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "horeko_gerecht_verbruik_gerecht_key_fkey"
            columns: ["gerecht_key"]
            isOneToOne: false
            referencedRelation: "horeko_recepten"
            referencedColumns: ["horeko_key"]
          },
          {
            foreignKeyName: "horeko_gerecht_verbruik_horeko_artikel_id_fkey"
            columns: ["horeko_artikel_id"]
            isOneToOne: false
            referencedRelation: "horeko_artikelen"
            referencedColumns: ["horeko_id"]
          },
          {
            foreignKeyName: "horeko_gerecht_verbruik_horeko_artikel_id_fkey"
            columns: ["horeko_artikel_id"]
            isOneToOne: false
            referencedRelation: "v_horeko_artikel_allergenen_effectief"
            referencedColumns: ["horeko_id"]
          },
        ]
      }
      horeko_recept_allergenen: {
        Row: {
          allergenen: Database["public"]["Enums"]["allergen"][]
          berekend_op: string
          ingredienten_bevestigd: number
          ingredienten_onbekend: number
          ingredienten_totaal: number
          ingredienten_voorstel: number
          recept_key: string
          sporen: Database["public"]["Enums"]["allergen"][]
          status: string
        }
        ComputedFields: never
        Insert: {
          allergenen?: Database["public"]["Enums"]["allergen"][]
          berekend_op?: string
          ingredienten_bevestigd?: number
          ingredienten_onbekend?: number
          ingredienten_totaal?: number
          ingredienten_voorstel?: number
          recept_key: string
          sporen?: Database["public"]["Enums"]["allergen"][]
          status: string
        }
        Update: {
          allergenen?: Database["public"]["Enums"]["allergen"][]
          berekend_op?: string
          ingredienten_bevestigd?: number
          ingredienten_onbekend?: number
          ingredienten_totaal?: number
          ingredienten_voorstel?: number
          recept_key?: string
          sporen?: Database["public"]["Enums"]["allergen"][]
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "horeko_recept_allergenen_recept_key_fkey"
            columns: ["recept_key"]
            isOneToOne: true
            referencedRelation: "horeko_recepten"
            referencedColumns: ["horeko_key"]
          },
        ]
      }
      horeko_recept_declaratie: {
        Row: {
          bevat: Database["public"]["Enums"]["allergen"][]
          bevat_mogelijk: Database["public"]["Enums"]["allergen"][]
          bevat_niet: Database["public"]["Enums"]["allergen"][]
          bron: string
          export_bestand: string | null
          export_datum: string | null
          extra_allergenen: Json | null
          gedeeltelijke_export: boolean
          geladen_op: string
          horeko_letop_onvolledig: boolean | null
          onbekend: Database["public"]["Enums"]["allergen"][]
          recept_key: string
        }
        ComputedFields: never
        Insert: {
          bevat?: Database["public"]["Enums"]["allergen"][]
          bevat_mogelijk?: Database["public"]["Enums"]["allergen"][]
          bevat_niet?: Database["public"]["Enums"]["allergen"][]
          bron?: string
          export_bestand?: string | null
          export_datum?: string | null
          extra_allergenen?: Json | null
          gedeeltelijke_export?: boolean
          geladen_op?: string
          horeko_letop_onvolledig?: boolean | null
          onbekend?: Database["public"]["Enums"]["allergen"][]
          recept_key: string
        }
        Update: {
          bevat?: Database["public"]["Enums"]["allergen"][]
          bevat_mogelijk?: Database["public"]["Enums"]["allergen"][]
          bevat_niet?: Database["public"]["Enums"]["allergen"][]
          bron?: string
          export_bestand?: string | null
          export_datum?: string | null
          extra_allergenen?: Json | null
          gedeeltelijke_export?: boolean
          geladen_op?: string
          horeko_letop_onvolledig?: boolean | null
          onbekend?: Database["public"]["Enums"]["allergen"][]
          recept_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "horeko_recept_declaratie_recept_key_fkey"
            columns: ["recept_key"]
            isOneToOne: true
            referencedRelation: "horeko_recepten"
            referencedColumns: ["horeko_key"]
          },
        ]
      }
      horeko_recept_regels: {
        Row: {
          artikel_id: string | null
          artikel_ontkoppeld: boolean
          component_artikel_id: number | null
          component_recept_key: string | null
          component_type: string | null
          eenheid: string | null
          gecontroleerd: boolean
          hoeveelheid: number | null
          id: number
          match_score: number | null
          notitie: string | null
          recept_key: string
          regel: string | null
          volgorde: number | null
        }
        ComputedFields: never
        Insert: {
          artikel_id?: string | null
          artikel_ontkoppeld?: boolean
          component_artikel_id?: number | null
          component_recept_key?: string | null
          component_type?: string | null
          eenheid?: string | null
          gecontroleerd?: boolean
          hoeveelheid?: number | null
          id?: number
          match_score?: number | null
          notitie?: string | null
          recept_key: string
          regel?: string | null
          volgorde?: number | null
        }
        Update: {
          artikel_id?: string | null
          artikel_ontkoppeld?: boolean
          component_artikel_id?: number | null
          component_recept_key?: string | null
          component_type?: string | null
          eenheid?: string | null
          gecontroleerd?: boolean
          hoeveelheid?: number | null
          id?: number
          match_score?: number | null
          notitie?: string | null
          recept_key?: string
          regel?: string | null
          volgorde?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "horeko_recept_regels_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "horeko_recept_regels_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "horeko_recept_regels_component_artikel_id_fkey"
            columns: ["component_artikel_id"]
            isOneToOne: false
            referencedRelation: "horeko_artikelen"
            referencedColumns: ["horeko_id"]
          },
          {
            foreignKeyName: "horeko_recept_regels_component_artikel_id_fkey"
            columns: ["component_artikel_id"]
            isOneToOne: false
            referencedRelation: "v_horeko_artikel_allergenen_effectief"
            referencedColumns: ["horeko_id"]
          },
          {
            foreignKeyName: "horeko_recept_regels_component_recept_key_fkey"
            columns: ["component_recept_key"]
            isOneToOne: false
            referencedRelation: "horeko_recepten"
            referencedColumns: ["horeko_key"]
          },
          {
            foreignKeyName: "horeko_recept_regels_recept_key_fkey"
            columns: ["recept_key"]
            isOneToOne: false
            referencedRelation: "horeko_recepten"
            referencedColumns: ["horeko_key"]
          },
        ]
      }
      horeko_recepten: {
        Row: {
          aantal_personen: number | null
          bereiding: string | null
          created_at: string | null
          dagen_houdbaar: number | null
          gecontroleerd_door: string | null
          gecontroleerd_op: string | null
          gerecht_id: string | null
          gewijzigd_in_horeko: string | null
          horeko_key: string
          kaartprijs: number | null
          kassanummer: string | null
          kosten_horeko: number | null
          lightspeed_product_id: string | null
          map: string | null
          match_status: string | null
          naam: string
          notitie: string | null
          opbrengst: number | null
          opbrengst_eenheid: string | null
          opbrengst_gecontroleerd: boolean
          recipe_id: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          aantal_personen?: number | null
          bereiding?: string | null
          created_at?: string | null
          dagen_houdbaar?: number | null
          gecontroleerd_door?: string | null
          gecontroleerd_op?: string | null
          gerecht_id?: string | null
          gewijzigd_in_horeko?: string | null
          horeko_key: string
          kaartprijs?: number | null
          kassanummer?: string | null
          kosten_horeko?: number | null
          lightspeed_product_id?: string | null
          map?: string | null
          match_status?: string | null
          naam: string
          notitie?: string | null
          opbrengst?: number | null
          opbrengst_eenheid?: string | null
          opbrengst_gecontroleerd?: boolean
          recipe_id?: string | null
          type: string
        }
        Update: {
          aantal_personen?: number | null
          bereiding?: string | null
          created_at?: string | null
          dagen_houdbaar?: number | null
          gecontroleerd_door?: string | null
          gecontroleerd_op?: string | null
          gerecht_id?: string | null
          gewijzigd_in_horeko?: string | null
          horeko_key?: string
          kaartprijs?: number | null
          kassanummer?: string | null
          kosten_horeko?: number | null
          lightspeed_product_id?: string | null
          map?: string | null
          match_status?: string | null
          naam?: string
          notitie?: string | null
          opbrengst?: number | null
          opbrengst_eenheid?: string | null
          opbrengst_gecontroleerd?: boolean
          recipe_id?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "horeko_recepten_gerecht_id_fkey"
            columns: ["gerecht_id"]
            isOneToOne: false
            referencedRelation: "gerechten"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "horeko_recepten_gerecht_id_fkey"
            columns: ["gerecht_id"]
            isOneToOne: false
            referencedRelation: "v_gerecht_allergenen"
            referencedColumns: ["gerecht_id"]
          },
          {
            foreignKeyName: "horeko_recepten_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "horeko_recepten_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "v_recept_allergenen"
            referencedColumns: ["recept_id"]
          },
        ]
      }
      idea_box_submissions: {
        Row: {
          created_at: string
          id: string
          idea_text: string
          location: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          idea_text: string
          location: string
        }
        Update: {
          created_at?: string
          id?: string
          idea_text?: string
          location?: string
        }
        Relationships: []
      }
      inkoop_order_regels: {
        Row: {
          aantal: number
          artikel_id: string | null
          artikelnummer: string | null
          besteleenheid_code: string | null
          besteleenheid_id: string | null
          bron: string
          created_at: string
          handmatig_aangepast: boolean
          id: string
          inhoud_per_besteleenheid: number | null
          is_backorder: boolean
          omschrijving: string
          ontvangen_aantal: number | null
          order_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aantal: number
          artikel_id?: string | null
          artikelnummer?: string | null
          besteleenheid_code?: string | null
          besteleenheid_id?: string | null
          bron?: string
          created_at?: string
          handmatig_aangepast?: boolean
          id?: string
          inhoud_per_besteleenheid?: number | null
          is_backorder?: boolean
          omschrijving: string
          ontvangen_aantal?: number | null
          order_id: string
          updated_at?: string
        }
        Update: {
          aantal?: number
          artikel_id?: string | null
          artikelnummer?: string | null
          besteleenheid_code?: string | null
          besteleenheid_id?: string | null
          bron?: string
          created_at?: string
          handmatig_aangepast?: boolean
          id?: string
          inhoud_per_besteleenheid?: number | null
          is_backorder?: boolean
          omschrijving?: string
          ontvangen_aantal?: number | null
          order_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inkoop_order_regels_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inkoop_order_regels_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inkoop_order_regels_besteleenheid_id_fkey"
            columns: ["besteleenheid_id"]
            isOneToOne: false
            referencedRelation: "eenheden"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inkoop_order_regels_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "inkoop_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      inkoop_orders: {
        Row: {
          besteld_door: string | null
          besteld_op: string | null
          bestelnummer: string
          created_at: string
          deleted_at: string | null
          extern_ordernummer: string | null
          extern_status: string | null
          extern_totaal: number | null
          id: string
          kanaal: string
          laatste_fout: string | null
          leverancier_id: string
          leverdatum: string | null
          notitie: string | null
          ontvangen_op: string | null
          status: string
          telronde_id: string | null
          updated_at: string
          verzonden_op: string | null
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          besteld_door?: string | null
          besteld_op?: string | null
          bestelnummer: string
          created_at?: string
          deleted_at?: string | null
          extern_ordernummer?: string | null
          extern_status?: string | null
          extern_totaal?: number | null
          id?: string
          kanaal: string
          laatste_fout?: string | null
          leverancier_id: string
          leverdatum?: string | null
          notitie?: string | null
          ontvangen_op?: string | null
          status?: string
          telronde_id?: string | null
          updated_at?: string
          verzonden_op?: string | null
          vestiging: string
        }
        Update: {
          besteld_door?: string | null
          besteld_op?: string | null
          bestelnummer?: string
          created_at?: string
          deleted_at?: string | null
          extern_ordernummer?: string | null
          extern_status?: string | null
          extern_totaal?: number | null
          id?: string
          kanaal?: string
          laatste_fout?: string | null
          leverancier_id?: string
          leverdatum?: string | null
          notitie?: string | null
          ontvangen_op?: string | null
          status?: string
          telronde_id?: string | null
          updated_at?: string
          verzonden_op?: string | null
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "inkoop_orders_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inkoop_orders_telronde_id_fkey"
            columns: ["telronde_id"]
            isOneToOne: false
            referencedRelation: "telrondes"
            referencedColumns: ["id"]
          },
        ]
      }
      internal_order_items: {
        Row: {
          artikel_id: string | null
          bron: string
          created_at: string | null
          eenheid_id: string | null
          handmatig_aangepast: boolean
          id: string
          ontvangen_aantal: number | null
          order_id: string
          product_name: string
          quantity: number
          unit: string
        }
        ComputedFields: never
        Insert: {
          artikel_id?: string | null
          bron?: string
          created_at?: string | null
          eenheid_id?: string | null
          handmatig_aangepast?: boolean
          id?: string
          ontvangen_aantal?: number | null
          order_id: string
          product_name: string
          quantity: number
          unit?: string
        }
        Update: {
          artikel_id?: string | null
          bron?: string
          created_at?: string | null
          eenheid_id?: string | null
          handmatig_aangepast?: boolean
          id?: string
          ontvangen_aantal?: number | null
          order_id?: string
          product_name?: string
          quantity?: number
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "internal_order_items_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_order_items_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_order_items_eenheid_id_fkey"
            columns: ["eenheid_id"]
            isOneToOne: false
            referencedRelation: "eenheden"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "internal_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      internal_orders: {
        Row: {
          approved_by: string | null
          created_at: string | null
          delivery_date: string
          from_location: string
          id: string
          notes: string | null
          order_number: string
          received_at: string | null
          receiver_notes: string | null
          requested_by: string
          status: string
          to_location: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          created_at?: string | null
          delivery_date: string
          from_location: string
          id?: string
          notes?: string | null
          order_number: string
          received_at?: string | null
          receiver_notes?: string | null
          requested_by: string
          status?: string
          to_location: string
          updated_at?: string | null
        }
        Update: {
          approved_by?: string | null
          created_at?: string | null
          delivery_date?: string
          from_location?: string
          id?: string
          notes?: string | null
          order_number?: string
          received_at?: string | null
          receiver_notes?: string | null
          requested_by?: string
          status?: string
          to_location?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      interne_aanvraag: {
        Row: {
          aanvraag_sleutel: string | null
          artikel_id: string | null
          besteld_aantal: number
          besteld_door: string | null
          besteld_op: string
          bevestigd_door: string | null
          bevestigd_op: string | null
          created_at: string
          eenheid: string
          geannuleerd_aantal: number
          geannuleerd_door: string | null
          geannuleerd_op: string | null
          gewenste_leverdag: string | null
          id: string
          klaar_aantal: number
          klaar_door: string | null
          klaar_op: string | null
          meegegeven_aantal: number
          meegegeven_door: string | null
          meegegeven_op: string | null
          mep_aantal: number
          mep_datum: string | null
          mep_klaar_aantal: number
          mep_taak_id: string | null
          naar_vestiging: string
          notitie: string | null
          ontvangen_aantal: number
          ontvangen_door: string | null
          ontvangen_op: string | null
          ontvangst_opmerking: string | null
          ontvangst_regel_id: string | null
          product_id: string | null
          proef: boolean
          status: string
          updated_at: string
          van_vestiging: string
          verwachte_leverdag: string | null
          voorraad_aantal: number
          vrije_naam: string | null
        }
        ComputedFields: never
        Insert: {
          aanvraag_sleutel?: string | null
          artikel_id?: string | null
          besteld_aantal: number
          besteld_door?: string | null
          besteld_op?: string
          bevestigd_door?: string | null
          bevestigd_op?: string | null
          created_at?: string
          eenheid: string
          geannuleerd_aantal?: number
          geannuleerd_door?: string | null
          geannuleerd_op?: string | null
          gewenste_leverdag?: string | null
          id?: string
          klaar_aantal?: number
          klaar_door?: string | null
          klaar_op?: string | null
          meegegeven_aantal?: number
          meegegeven_door?: string | null
          meegegeven_op?: string | null
          mep_aantal?: number
          mep_datum?: string | null
          mep_klaar_aantal?: number
          mep_taak_id?: string | null
          naar_vestiging?: string
          notitie?: string | null
          ontvangen_aantal?: number
          ontvangen_door?: string | null
          ontvangen_op?: string | null
          ontvangst_opmerking?: string | null
          ontvangst_regel_id?: string | null
          product_id?: string | null
          proef?: boolean
          status?: string
          updated_at?: string
          van_vestiging?: string
          verwachte_leverdag?: string | null
          voorraad_aantal?: number
          vrije_naam?: string | null
        }
        Update: {
          aanvraag_sleutel?: string | null
          artikel_id?: string | null
          besteld_aantal?: number
          besteld_door?: string | null
          besteld_op?: string
          bevestigd_door?: string | null
          bevestigd_op?: string | null
          created_at?: string
          eenheid?: string
          geannuleerd_aantal?: number
          geannuleerd_door?: string | null
          geannuleerd_op?: string | null
          gewenste_leverdag?: string | null
          id?: string
          klaar_aantal?: number
          klaar_door?: string | null
          klaar_op?: string | null
          meegegeven_aantal?: number
          meegegeven_door?: string | null
          meegegeven_op?: string | null
          mep_aantal?: number
          mep_datum?: string | null
          mep_klaar_aantal?: number
          mep_taak_id?: string | null
          naar_vestiging?: string
          notitie?: string | null
          ontvangen_aantal?: number
          ontvangen_door?: string | null
          ontvangen_op?: string | null
          ontvangst_opmerking?: string | null
          ontvangst_regel_id?: string | null
          product_id?: string | null
          proef?: boolean
          status?: string
          updated_at?: string
          van_vestiging?: string
          verwachte_leverdag?: string | null
          voorraad_aantal?: number
          vrije_naam?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "interne_aanvraag_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interne_aanvraag_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interne_aanvraag_mep_taak_id_fkey"
            columns: ["mep_taak_id"]
            isOneToOne: false
            referencedRelation: "mep_taken"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interne_aanvraag_ontvangst_regel_id_fkey"
            columns: ["ontvangst_regel_id"]
            isOneToOne: false
            referencedRelation: "ontvangst_regel"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interne_aanvraag_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "interne_producten"
            referencedColumns: ["id"]
          },
        ]
      }
      interne_bestelling: {
        Row: {
          aantal: number
          aanvraag_sleutel: string | null
          bestel_signaal_id: string | null
          besteld_door: string | null
          besteld_op: string
          created_at: string
          eenheid: string
          geannuleerd_door: string | null
          geannuleerd_op: string | null
          geleverd_aantal: number | null
          geleverd_door: string | null
          geleverd_op: string | null
          id: string
          mep_datum: string
          mep_taak_id: string | null
          naar_vestiging: string
          notitie: string | null
          ontvangen_aantal: number | null
          ontvangen_door: string | null
          ontvangen_op: string | null
          ontvangst_opmerking: string | null
          ontvangst_regel_id: string | null
          product_id: string
          status: string
          updated_at: string
          van_vestiging: string
        }
        ComputedFields: never
        Insert: {
          aantal: number
          aanvraag_sleutel?: string | null
          bestel_signaal_id?: string | null
          besteld_door?: string | null
          besteld_op?: string
          created_at?: string
          eenheid: string
          geannuleerd_door?: string | null
          geannuleerd_op?: string | null
          geleverd_aantal?: number | null
          geleverd_door?: string | null
          geleverd_op?: string | null
          id?: string
          mep_datum: string
          mep_taak_id?: string | null
          naar_vestiging: string
          notitie?: string | null
          ontvangen_aantal?: number | null
          ontvangen_door?: string | null
          ontvangen_op?: string | null
          ontvangst_opmerking?: string | null
          ontvangst_regel_id?: string | null
          product_id: string
          status?: string
          updated_at?: string
          van_vestiging: string
        }
        Update: {
          aantal?: number
          aanvraag_sleutel?: string | null
          bestel_signaal_id?: string | null
          besteld_door?: string | null
          besteld_op?: string
          created_at?: string
          eenheid?: string
          geannuleerd_door?: string | null
          geannuleerd_op?: string | null
          geleverd_aantal?: number | null
          geleverd_door?: string | null
          geleverd_op?: string | null
          id?: string
          mep_datum?: string
          mep_taak_id?: string | null
          naar_vestiging?: string
          notitie?: string | null
          ontvangen_aantal?: number | null
          ontvangen_door?: string | null
          ontvangen_op?: string | null
          ontvangst_opmerking?: string | null
          ontvangst_regel_id?: string | null
          product_id?: string
          status?: string
          updated_at?: string
          van_vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "interne_bestelling_mep_taak_id_fkey"
            columns: ["mep_taak_id"]
            isOneToOne: false
            referencedRelation: "mep_taken"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interne_bestelling_ontvangst_regel_id_fkey"
            columns: ["ontvangst_regel_id"]
            isOneToOne: false
            referencedRelation: "ontvangst_regel"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interne_bestelling_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "interne_producten"
            referencedColumns: ["id"]
          },
        ]
      }
      interne_leverdagen: {
        Row: {
          actief: boolean
          created_at: string
          deadline_tijd: string | null
          deleted_at: string | null
          id: string
          naar_vestiging: string
          notitie: string | null
          updated_at: string
          van_vestiging: string
          weekdag: number
        }
        ComputedFields: never
        Insert: {
          actief?: boolean
          created_at?: string
          deadline_tijd?: string | null
          deleted_at?: string | null
          id?: string
          naar_vestiging: string
          notitie?: string | null
          updated_at?: string
          van_vestiging: string
          weekdag: number
        }
        Update: {
          actief?: boolean
          created_at?: string
          deadline_tijd?: string | null
          deleted_at?: string | null
          id?: string
          naar_vestiging?: string
          notitie?: string | null
          updated_at?: string
          van_vestiging?: string
          weekdag?: number
        }
        Relationships: []
      }
      interne_producten: {
        Row: {
          actief: boolean
          artikel_id: string | null
          artikel_vorm_id: string | null
          created_at: string
          deleted_at: string | null
          eenheid: string
          gewijzigd_door: string | null
          id: string
          inhoud_eenheid: string | null
          inhoud_per_eenheid: number | null
          max_per_bestelling: number | null
          mep_categorie: string | null
          mep_handeling: string | null
          naam: string
          naar_vestiging: string
          notitie: string | null
          recept_id: string | null
          updated_at: string
          v2_beschikbaar: boolean | null
          van_vestiging: string
          volgorde: number
        }
        ComputedFields: never
        Insert: {
          actief?: boolean
          artikel_id?: string | null
          artikel_vorm_id?: string | null
          created_at?: string
          deleted_at?: string | null
          eenheid?: string
          gewijzigd_door?: string | null
          id?: string
          inhoud_eenheid?: string | null
          inhoud_per_eenheid?: number | null
          max_per_bestelling?: number | null
          mep_categorie?: string | null
          mep_handeling?: string | null
          naam: string
          naar_vestiging: string
          notitie?: string | null
          recept_id?: string | null
          updated_at?: string
          v2_beschikbaar?: boolean | null
          van_vestiging: string
          volgorde?: number
        }
        Update: {
          actief?: boolean
          artikel_id?: string | null
          artikel_vorm_id?: string | null
          created_at?: string
          deleted_at?: string | null
          eenheid?: string
          gewijzigd_door?: string | null
          id?: string
          inhoud_eenheid?: string | null
          inhoud_per_eenheid?: number | null
          max_per_bestelling?: number | null
          mep_categorie?: string | null
          mep_handeling?: string | null
          naam?: string
          naar_vestiging?: string
          notitie?: string | null
          recept_id?: string | null
          updated_at?: string
          v2_beschikbaar?: boolean | null
          van_vestiging?: string
          volgorde?: number
        }
        Relationships: [
          {
            foreignKeyName: "interne_producten_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interne_producten_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interne_producten_artikel_vorm_id_fkey"
            columns: ["artikel_vorm_id"]
            isOneToOne: false
            referencedRelation: "artikel_vormen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interne_producten_recept_id_fkey"
            columns: ["recept_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interne_producten_recept_id_fkey"
            columns: ["recept_id"]
            isOneToOne: false
            referencedRelation: "v_recept_allergenen"
            referencedColumns: ["recept_id"]
          },
        ]
      }
      kassa_afdrachten: {
        Row: {
          created_at: string
          created_by: string | null
          date: string
          extra: NonNullable<Json>
          id: string
          kassa_lade_denominations: NonNullable<Json>
          kassa_lade_total: number
          location: string
          naam: string
          opmerkingen: string | null
          total: number
          type: string
          week_number: number
          wisselkas_denominations: NonNullable<Json>
          wisselkas_total: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          date?: string
          extra?: NonNullable<Json>
          id?: string
          kassa_lade_denominations?: NonNullable<Json>
          kassa_lade_total?: number
          location: string
          naam: string
          opmerkingen?: string | null
          total?: number
          type: string
          week_number: number
          wisselkas_denominations?: NonNullable<Json>
          wisselkas_total?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          date?: string
          extra?: NonNullable<Json>
          id?: string
          kassa_lade_denominations?: NonNullable<Json>
          kassa_lade_total?: number
          location?: string
          naam?: string
          opmerkingen?: string | null
          total?: number
          type?: string
          week_number?: number
          wisselkas_denominations?: NonNullable<Json>
          wisselkas_total?: number
        }
        Relationships: []
      }
      kassa_verkoop_dag: {
        Row: {
          aantal: number
          created_at: string
          datum: string
          id: string
          lightspeed_product_id: string
          omzet_excl: number
          omzet_incl: number
          productnaam: string
          updated_at: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          aantal?: number
          created_at?: string
          datum: string
          id?: string
          lightspeed_product_id: string
          omzet_excl?: number
          omzet_incl?: number
          productnaam?: string
          updated_at?: string
          vestiging: string
        }
        Update: {
          aantal?: number
          created_at?: string
          datum?: string
          id?: string
          lightspeed_product_id?: string
          omzet_excl?: number
          omzet_incl?: number
          productnaam?: string
          updated_at?: string
          vestiging?: string
        }
        Relationships: []
      }
      keten_instellingen: {
        Row: {
          created_at: string
          cycle_count_aantal: number
          id: string
          updated_at: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cycle_count_aantal?: number
          id?: string
          updated_at?: string
          vestiging: string
        }
        Update: {
          created_at?: string
          cycle_count_aantal?: number
          id?: string
          updated_at?: string
          vestiging?: string
        }
        Relationships: []
      }
      keuken_telartikel: {
        Row: {
          actief: boolean
          artikel_id: string
          artikel_vorm_id: string | null
          basis_eenheid: string
          bron_vestiging: string
          created_at: string
          id: string
          in_telpool: boolean
          leverancier_id: string | null
          notitie: string | null
          opslag_pct: number
          tel_afbeelding: string | null
          tel_factor: number
          tel_hint: string | null
          tel_label: string
          tel_moment: string
          vaste_teller: string | null
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          actief?: boolean
          artikel_id: string
          artikel_vorm_id?: string | null
          basis_eenheid: string
          bron_vestiging: string
          created_at?: string
          id?: string
          in_telpool?: boolean
          leverancier_id?: string | null
          notitie?: string | null
          opslag_pct?: number
          tel_afbeelding?: string | null
          tel_factor?: number
          tel_hint?: string | null
          tel_label?: string
          tel_moment?: string
          vaste_teller?: string | null
          vestiging: string
        }
        Update: {
          actief?: boolean
          artikel_id?: string
          artikel_vorm_id?: string | null
          basis_eenheid?: string
          bron_vestiging?: string
          created_at?: string
          id?: string
          in_telpool?: boolean
          leverancier_id?: string | null
          notitie?: string | null
          opslag_pct?: number
          tel_afbeelding?: string | null
          tel_factor?: number
          tel_hint?: string | null
          tel_label?: string
          tel_moment?: string
          vaste_teller?: string | null
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "keuken_telartikel_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      keuken_telling: {
        Row: {
          aantal: number
          basis: number
          betrouwbaar: boolean
          datum: string
          geteld_door: string | null
          geteld_op: string
          id: string
          moment: string
          telartikel_id: string
          vervangt: string | null
        }
        ComputedFields: never
        Insert: {
          aantal: number
          basis: number
          betrouwbaar?: boolean
          datum: string
          geteld_door?: string | null
          geteld_op?: string
          id?: string
          moment: string
          telartikel_id: string
          vervangt?: string | null
        }
        Update: {
          aantal?: number
          basis?: number
          betrouwbaar?: boolean
          datum?: string
          geteld_door?: string | null
          geteld_op?: string
          id?: string
          moment?: string
          telartikel_id?: string
          vervangt?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "keuken_telling_telartikel_id_fkey"
            columns: ["telartikel_id"]
            isOneToOne: false
            referencedRelation: "keuken_telartikel"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "keuken_telling_vervangt_fkey"
            columns: ["vervangt"]
            isOneToOne: false
            referencedRelation: "keuken_telling"
            referencedColumns: ["id"]
          },
        ]
      }
      keuken_tussenweg_cache: {
        Row: {
          bijgewerkt_op: string
          sleutel: string
          waarde: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          bijgewerkt_op?: string
          sleutel: string
          waarde: NonNullable<Json>
        }
        Update: {
          bijgewerkt_op?: string
          sleutel?: string
          waarde?: NonNullable<Json>
        }
        Relationships: []
      }
      kitchen_tasks: {
        Row: {
          assigned_to: string | null
          category: string
          completed: boolean | null
          completed_at: string | null
          completed_by: string | null
          created_at: string | null
          created_by: string
          description: string | null
          due_date: string | null
          frequency: string
          id: string
          location: string
          title: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          category: string
          completed?: boolean | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string | null
          created_by: string
          description?: string | null
          due_date?: string | null
          frequency: string
          id?: string
          location: string
          title: string
        }
        Update: {
          assigned_to?: string | null
          category?: string
          completed?: boolean | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string | null
          created_by?: string
          description?: string | null
          due_date?: string | null
          frequency?: string
          id?: string
          location?: string
          title?: string
        }
        Relationships: []
      }
      koelcel_check_items: {
        Row: {
          aanvul_tot: number | null
          actief: boolean
          artikel_id: string | null
          bak_maat: string | null
          batch_aantal: number | null
          bestel_eenheid: string | null
          bestel_inhoud: number | null
          bestelpunt: number | null
          bon_notitie: string | null
          bron: string
          categorie: string | null
          created_at: string
          doel_aantal: number
          doel_aantal_druk: number | null
          eenheid: string
          formaat: string | null
          id: string
          lade_id: string | null
          leverancier: string | null
          naam: string
          plek: string
          product_sleutel: string | null
          reserve_doel: number
          type: string
          updated_at: string
          vestiging: string
          volgorde: number
          vulnorm: string
        }
        ComputedFields: never
        Insert: {
          aanvul_tot?: number | null
          actief?: boolean
          artikel_id?: string | null
          bak_maat?: string | null
          batch_aantal?: number | null
          bestel_eenheid?: string | null
          bestel_inhoud?: number | null
          bestelpunt?: number | null
          bon_notitie?: string | null
          bron?: string
          categorie?: string | null
          created_at?: string
          doel_aantal?: number
          doel_aantal_druk?: number | null
          eenheid?: string
          formaat?: string | null
          id?: string
          lade_id?: string | null
          leverancier?: string | null
          naam: string
          plek?: string
          product_sleutel?: string | null
          reserve_doel?: number
          type?: string
          updated_at?: string
          vestiging: string
          volgorde?: number
          vulnorm?: string
        }
        Update: {
          aanvul_tot?: number | null
          actief?: boolean
          artikel_id?: string | null
          bak_maat?: string | null
          batch_aantal?: number | null
          bestel_eenheid?: string | null
          bestel_inhoud?: number | null
          bestelpunt?: number | null
          bon_notitie?: string | null
          bron?: string
          categorie?: string | null
          created_at?: string
          doel_aantal?: number
          doel_aantal_druk?: number | null
          eenheid?: string
          formaat?: string | null
          id?: string
          lade_id?: string | null
          leverancier?: string | null
          naam?: string
          plek?: string
          product_sleutel?: string | null
          reserve_doel?: number
          type?: string
          updated_at?: string
          vestiging?: string
          volgorde?: number
          vulnorm?: string
        }
        Relationships: [
          {
            foreignKeyName: "koelcel_check_items_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "koelcel_check_items_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "koelcel_check_items_lade_id_fkey"
            columns: ["lade_id"]
            isOneToOne: false
            referencedRelation: "voorraad_lades"
            referencedColumns: ["id"]
          },
        ]
      }
      koelcel_checks: {
        Row: {
          aantal_doorgezet: number | null
          created_at: string
          created_by: string | null
          datum: string
          doorgezet_naar: string | null
          geteld_aantal: number | null
          id: string
          item_id: string
          mep_taak_id: string | null
          status: string
          updated_at: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          aantal_doorgezet?: number | null
          created_at?: string
          created_by?: string | null
          datum: string
          doorgezet_naar?: string | null
          geteld_aantal?: number | null
          id?: string
          item_id: string
          mep_taak_id?: string | null
          status: string
          updated_at?: string
          vestiging: string
        }
        Update: {
          aantal_doorgezet?: number | null
          created_at?: string
          created_by?: string | null
          datum?: string
          doorgezet_naar?: string | null
          geteld_aantal?: number | null
          id?: string
          item_id?: string
          mep_taak_id?: string | null
          status?: string
          updated_at?: string
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "koelcel_checks_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "koelcel_check_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "koelcel_checks_mep_taak_id_fkey"
            columns: ["mep_taak_id"]
            isOneToOne: false
            referencedRelation: "mep_taken"
            referencedColumns: ["id"]
          },
        ]
      }
      kooyman_sync_log: {
        Row: {
          backorders: Json | null
          bron: string
          doel: string
          fout: string | null
          gestart_op: string
          id: string
          leveringen: Json | null
          modus: string
          n_backorder_regels: number | null
          n_backorders: number | null
          n_pakbon_regels: number | null
          n_pakbonnen: number | null
          uitkomst: Json | null
        }
        ComputedFields: never
        Insert: {
          backorders?: Json | null
          bron: string
          doel: string
          fout?: string | null
          gestart_op?: string
          id?: string
          leveringen?: Json | null
          modus: string
          n_backorder_regels?: number | null
          n_backorders?: number | null
          n_pakbon_regels?: number | null
          n_pakbonnen?: number | null
          uitkomst?: Json | null
        }
        Update: {
          backorders?: Json | null
          bron?: string
          doel?: string
          fout?: string | null
          gestart_op?: string
          id?: string
          leveringen?: Json | null
          modus?: string
          n_backorder_regels?: number | null
          n_backorders?: number | null
          n_pakbon_regels?: number | null
          n_pakbonnen?: number | null
          uitkomst?: Json | null
        }
        Relationships: []
      }
      leave_requests: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          end_date: string
          id: string
          reason: string | null
          start_date: string
          status: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          end_date: string
          id?: string
          reason?: string | null
          start_date: string
          status?: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          end_date?: string
          id?: string
          reason?: string | null
          start_date?: string
          status?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      leer_voorstel: {
        Row: {
          artikel_id: string | null
          beoordeeld_door: string | null
          beoordeeld_op: string | null
          bijgewerkt_op: string
          created_at: string
          huidige_waarde: number | null
          id: string
          onderbouwing: NonNullable<Json>
          onderwerp: string
          soort: string
          status: string
          vestiging: string
          voorgestelde_waarde: number | null
          voorraad_artikel_id: string | null
        }
        ComputedFields: never
        Insert: {
          artikel_id?: string | null
          beoordeeld_door?: string | null
          beoordeeld_op?: string | null
          bijgewerkt_op?: string
          created_at?: string
          huidige_waarde?: number | null
          id?: string
          onderbouwing: NonNullable<Json>
          onderwerp: string
          soort: string
          status?: string
          vestiging: string
          voorgestelde_waarde?: number | null
          voorraad_artikel_id?: string | null
        }
        Update: {
          artikel_id?: string | null
          beoordeeld_door?: string | null
          beoordeeld_op?: string | null
          bijgewerkt_op?: string
          created_at?: string
          huidige_waarde?: number | null
          id?: string
          onderbouwing?: NonNullable<Json>
          onderwerp?: string
          soort?: string
          status?: string
          vestiging?: string
          voorgestelde_waarde?: number | null
          voorraad_artikel_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leer_voorstel_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leer_voorstel_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leer_voorstel_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "v_voorraad_stand"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leer_voorstel_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "voorraad_artikel"
            referencedColumns: ["id"]
          },
        ]
      }
      leverancier_artikel_vestiging: {
        Row: {
          actief: boolean
          artikel_id: string
          artikelnummer: string | null
          besteleenheid_id: string | null
          deleted_at: string | null
          inhoud_per_besteleenheid: number | null
          is_voorkeur: boolean
          leverancier_id: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          actief?: boolean
          artikel_id: string
          artikelnummer?: string | null
          besteleenheid_id?: string | null
          deleted_at?: string | null
          inhoud_per_besteleenheid?: number | null
          is_voorkeur?: boolean
          leverancier_id: string
          vestiging: string
        }
        Update: {
          actief?: boolean
          artikel_id?: string
          artikelnummer?: string | null
          besteleenheid_id?: string | null
          deleted_at?: string | null
          inhoud_per_besteleenheid?: number | null
          is_voorkeur?: boolean
          leverancier_id?: string
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "leverancier_artikel_vestiging_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leverancier_artikel_vestiging_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leverancier_artikel_vestiging_besteleenheid_id_fkey"
            columns: ["besteleenheid_id"]
            isOneToOne: false
            referencedRelation: "eenheden"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leverancier_artikel_vestiging_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      leverancier_artikelen: {
        Row: {
          actief: boolean
          artikel_id: string
          artikelnummer: string | null
          besteleenheid_id: string | null
          created_at: string
          deleted_at: string | null
          id: string
          inhoud_per_besteleenheid: number | null
          is_voorkeur: boolean
          leverancier_id: string
          netto_prijs: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actief?: boolean
          artikel_id: string
          artikelnummer?: string | null
          besteleenheid_id?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          inhoud_per_besteleenheid?: number | null
          is_voorkeur?: boolean
          leverancier_id: string
          netto_prijs?: number | null
          updated_at?: string
        }
        Update: {
          actief?: boolean
          artikel_id?: string
          artikelnummer?: string | null
          besteleenheid_id?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          inhoud_per_besteleenheid?: number | null
          is_voorkeur?: boolean
          leverancier_id?: string
          netto_prijs?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leverancier_artikelen_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leverancier_artikelen_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leverancier_artikelen_besteleenheid_id_fkey"
            columns: ["besteleenheid_id"]
            isOneToOne: false
            referencedRelation: "eenheden"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leverancier_artikelen_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      leverancier_besteldagen: {
        Row: {
          actief: boolean
          created_at: string
          deadline_tijd: string | null
          deleted_at: string | null
          geldig_tot: string | null
          geldig_vanaf: string | null
          id: string
          leverancier_id: string
          leverdag_offset: number
          updated_at: string
          vestiging: string | null
          weekdag: number
        }
        ComputedFields: never
        Insert: {
          actief?: boolean
          created_at?: string
          deadline_tijd?: string | null
          deleted_at?: string | null
          geldig_tot?: string | null
          geldig_vanaf?: string | null
          id?: string
          leverancier_id: string
          leverdag_offset?: number
          updated_at?: string
          vestiging?: string | null
          weekdag: number
        }
        Update: {
          actief?: boolean
          created_at?: string
          deadline_tijd?: string | null
          deleted_at?: string | null
          geldig_tot?: string | null
          geldig_vanaf?: string | null
          id?: string
          leverancier_id?: string
          leverdag_offset?: number
          updated_at?: string
          vestiging?: string | null
          weekdag?: number
        }
        Relationships: [
          {
            foreignKeyName: "leverancier_besteldagen_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      leverancier_keuze_regel: {
        Row: {
          artikel_id: string | null
          categorie: string | null
          goedgekeurd_door: string | null
          goedgekeurd_op: string | null
          id: string
          leverancier_id: string | null
          reden: string
          soort: string
        }
        ComputedFields: never
        Insert: {
          artikel_id?: string | null
          categorie?: string | null
          goedgekeurd_door?: string | null
          goedgekeurd_op?: string | null
          id?: string
          leverancier_id?: string | null
          reden: string
          soort: string
        }
        Update: {
          artikel_id?: string | null
          categorie?: string | null
          goedgekeurd_door?: string | null
          goedgekeurd_op?: string | null
          id?: string
          leverancier_id?: string | null
          reden?: string
          soort?: string
        }
        Relationships: [
          {
            foreignKeyName: "leverancier_keuze_regel_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leverancier_keuze_regel_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leverancier_keuze_regel_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      leverancier_levering: {
        Row: {
          bezorg_vestiging: string | null
          bezorgkosten: number | null
          bron: string | null
          gratis_vanaf: number | null
          leverancier_id: string
          leverdagen: number[] | null
          levert: boolean
          minimumorder: number | null
          notitie: string | null
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          bezorg_vestiging?: string | null
          bezorgkosten?: number | null
          bron?: string | null
          gratis_vanaf?: number | null
          leverancier_id: string
          leverdagen?: number[] | null
          levert?: boolean
          minimumorder?: number | null
          notitie?: string | null
          vestiging: string
        }
        Update: {
          bezorg_vestiging?: string | null
          bezorgkosten?: number | null
          bron?: string | null
          gratis_vanaf?: number | null
          leverancier_id?: string
          leverdagen?: number[] | null
          levert?: boolean
          minimumorder?: number | null
          notitie?: string | null
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "leverancier_levering_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      leverancier_vestiging_config: {
        Row: {
          actief: boolean
          api_sleutel_referentie: string | null
          created_at: string
          deleted_at: string | null
          id: string
          klantnummer: string | null
          leverancier_id: string
          portal_login_hint: string | null
          updated_at: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          actief?: boolean
          api_sleutel_referentie?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          klantnummer?: string | null
          leverancier_id: string
          portal_login_hint?: string | null
          updated_at?: string
          vestiging: string
        }
        Update: {
          actief?: boolean
          api_sleutel_referentie?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          klantnummer?: string | null
          leverancier_id?: string
          portal_login_hint?: string | null
          updated_at?: string
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "leverancier_vestiging_config_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      leveranciers: {
        Row: {
          actief: boolean
          api_basis_url: string | null
          contact_email: string | null
          contact_telefoon: string | null
          created_at: string
          deleted_at: string | null
          id: string
          kanaal: string
          naam: string
          notitie: string | null
          soort: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actief?: boolean
          api_basis_url?: string | null
          contact_email?: string | null
          contact_telefoon?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          kanaal?: string
          naam: string
          notitie?: string | null
          soort?: string
          updated_at?: string
        }
        Update: {
          actief?: boolean
          api_basis_url?: string | null
          contact_email?: string | null
          contact_telefoon?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          kanaal?: string
          naam?: string
          notitie?: string | null
          soort?: string
          updated_at?: string
        }
        Relationships: []
      }
      lightspeed_connections: {
        Row: {
          access_token: string | null
          created_at: string
          id: string
          laatste_fout: string | null
          laatste_sync_op: string | null
          merchant_id: string
          refresh_token: string | null
          refreshing_until: string | null
          status: string
          token_expires_at: string | null
          updated_at: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          created_at?: string
          id?: string
          laatste_fout?: string | null
          laatste_sync_op?: string | null
          merchant_id: string
          refresh_token?: string | null
          refreshing_until?: string | null
          status?: string
          token_expires_at?: string | null
          updated_at?: string
          vestiging: string
        }
        Update: {
          access_token?: string | null
          created_at?: string
          id?: string
          laatste_fout?: string | null
          laatste_sync_op?: string | null
          merchant_id?: string
          refresh_token?: string | null
          refreshing_until?: string | null
          status?: string
          token_expires_at?: string | null
          updated_at?: string
          vestiging?: string
        }
        Relationships: []
      }
      lightspeed_oauth_states: {
        Row: {
          code_verifier: string
          created_at: string
          expires_at: string
          state: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          code_verifier: string
          created_at?: string
          expires_at?: string
          state: string
          vestiging: string
        }
        Update: {
          code_verifier?: string
          created_at?: string
          expires_at?: string
          state?: string
          vestiging?: string
        }
        Relationships: []
      }
      maintenance_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      maintenance_tickets: {
        Row: {
          aangemaakt_op: string
          bijgewerkt_op: string
          foto_url: string | null
          id: string
          melder_id: string | null
          melder_naam: string | null
          melder_user_id: string | null
          plek: string | null
          prioriteit: string
          status: string
          titel: string
          toelichting: string | null
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          aangemaakt_op?: string
          bijgewerkt_op?: string
          foto_url?: string | null
          id?: string
          melder_id?: string | null
          melder_naam?: string | null
          melder_user_id?: string | null
          plek?: string | null
          prioriteit?: string
          status?: string
          titel: string
          toelichting?: string | null
          vestiging: string
        }
        Update: {
          aangemaakt_op?: string
          bijgewerkt_op?: string
          foto_url?: string | null
          id?: string
          melder_id?: string | null
          melder_naam?: string | null
          melder_user_id?: string | null
          plek?: string | null
          prioriteit?: string
          status?: string
          titel?: string
          toelichting?: string | null
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_tickets_melder_id_fkey"
            columns: ["melder_id"]
            isOneToOne: false
            referencedRelation: "maintenance_users"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_users: {
        Row: {
          actief: boolean
          created_at: string
          id: string
          naam: string
          pincode_hash: string
          rol: string
          updated_at: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          actief?: boolean
          created_at?: string
          id?: string
          naam: string
          pincode_hash: string
          rol?: string
          updated_at?: string
          vestiging?: string
        }
        Update: {
          actief?: boolean
          created_at?: string
          id?: string
          naam?: string
          pincode_hash?: string
          rol?: string
          updated_at?: string
          vestiging?: string
        }
        Relationships: []
      }
      mep_dagopbouw_log: {
        Row: {
          datum: string
          regels_toegevoegd: number
          uitgevoerd_op: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          datum: string
          regels_toegevoegd?: number
          uitgevoerd_op?: string
          vestiging: string
        }
        Update: {
          datum?: string
          regels_toegevoegd?: number
          uitgevoerd_op?: string
          vestiging?: string
        }
        Relationships: []
      }
      mep_handelingen: {
        Row: {
          actief: boolean
          created_at: string
          id: string
          naam: string
          sort_order: number
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          actief?: boolean
          created_at?: string
          id?: string
          naam: string
          sort_order?: number
          vestiging: string
        }
        Update: {
          actief?: boolean
          created_at?: string
          id?: string
          naam?: string
          sort_order?: number
          vestiging?: string
        }
        Relationships: []
      }
      mep_instellingen: {
        Row: {
          dagwissel_uur: number
          morgen_grens_uur: number
          updated_at: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          dagwissel_uur?: number
          morgen_grens_uur?: number
          updated_at?: string
          vestiging: string
        }
        Update: {
          dagwissel_uur?: number
          morgen_grens_uur?: number
          updated_at?: string
          vestiging?: string
        }
        Relationships: []
      }
      mep_planning: {
        Row: {
          aantal_klaar: number
          assigned_to: string | null
          bron: string
          completed_at: string | null
          completed_by: string | null
          created_at: string | null
          date: string
          deleted_at: string | null
          doorgeschoven_van: string | null
          doorschuif_teller: number
          eenheid: string | null
          employee_id: string | null
          handeling: string | null
          id: string
          location: string
          notes: string | null
          prioriteit: number
          quantity: number
          recipe_id: string | null
          sort_order: number
          sort_order_persoon: number
          status: string
          titel: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          aantal_klaar?: number
          assigned_to?: string | null
          bron?: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string | null
          date: string
          deleted_at?: string | null
          doorgeschoven_van?: string | null
          doorschuif_teller?: number
          eenheid?: string | null
          employee_id?: string | null
          handeling?: string | null
          id?: string
          location: string
          notes?: string | null
          prioriteit?: number
          quantity?: number
          recipe_id?: string | null
          sort_order?: number
          sort_order_persoon?: number
          status?: string
          titel: string
          updated_at?: string | null
        }
        Update: {
          aantal_klaar?: number
          assigned_to?: string | null
          bron?: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string | null
          date?: string
          deleted_at?: string | null
          doorgeschoven_van?: string | null
          doorschuif_teller?: number
          eenheid?: string | null
          employee_id?: string | null
          handeling?: string | null
          id?: string
          location?: string
          notes?: string | null
          prioriteit?: number
          quantity?: number
          recipe_id?: string | null
          sort_order?: number
          sort_order_persoon?: number
          status?: string
          titel?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mep_planning_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "foh_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mep_planning_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mep_planning_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "v_recept_allergenen"
            referencedColumns: ["recept_id"]
          },
        ]
      }
      mep_taak_afrondingen: {
        Row: {
          aantal_gemaakt: number
          afgerond_door: string | null
          afgerond_op: string
          batch_id: string | null
          id: string
          notitie: string | null
          taak_id: string
          temperatuur: number | null
        }
        ComputedFields: never
        Insert: {
          aantal_gemaakt?: number
          afgerond_door?: string | null
          afgerond_op?: string
          batch_id?: string | null
          id?: string
          notitie?: string | null
          taak_id: string
          temperatuur?: number | null
        }
        Update: {
          aantal_gemaakt?: number
          afgerond_door?: string | null
          afgerond_op?: string
          batch_id?: string | null
          id?: string
          notitie?: string | null
          taak_id?: string
          temperatuur?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mep_taak_afrondingen_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "productie_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mep_taak_afrondingen_taak_id_fkey"
            columns: ["taak_id"]
            isOneToOne: false
            referencedRelation: "mep_taken"
            referencedColumns: ["id"]
          },
        ]
      }
      mep_taken: {
        Row: {
          artikel_id: string | null
          categorie: string
          created_at: string
          created_by: string | null
          deadline: string | null
          doel_aantal: number | null
          doel_eenheid: string | null
          handeling: string | null
          id: string
          methode_id: string | null
          notitie: string | null
          prioriteit: number
          recept_id: string | null
          status: string
          taak_datum: string
          titel: string
          toegewezen_aan: string | null
          updated_at: string
          vestiging: string
          volgorde: number
        }
        ComputedFields: never
        Insert: {
          artikel_id?: string | null
          categorie?: string
          created_at?: string
          created_by?: string | null
          deadline?: string | null
          doel_aantal?: number | null
          doel_eenheid?: string | null
          handeling?: string | null
          id?: string
          methode_id?: string | null
          notitie?: string | null
          prioriteit?: number
          recept_id?: string | null
          status?: string
          taak_datum?: string
          titel: string
          toegewezen_aan?: string | null
          updated_at?: string
          vestiging: string
          volgorde?: number
        }
        Update: {
          artikel_id?: string | null
          categorie?: string
          created_at?: string
          created_by?: string | null
          deadline?: string | null
          doel_aantal?: number | null
          doel_eenheid?: string | null
          handeling?: string | null
          id?: string
          methode_id?: string | null
          notitie?: string | null
          prioriteit?: number
          recept_id?: string | null
          status?: string
          taak_datum?: string
          titel?: string
          toegewezen_aan?: string | null
          updated_at?: string
          vestiging?: string
          volgorde?: number
        }
        Relationships: [
          {
            foreignKeyName: "mep_taken_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mep_taken_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mep_taken_methode_id_fkey"
            columns: ["methode_id"]
            isOneToOne: false
            referencedRelation: "halffabricaat_methodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mep_taken_recept_id_fkey"
            columns: ["recept_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mep_taken_recept_id_fkey"
            columns: ["recept_id"]
            isOneToOne: false
            referencedRelation: "v_recept_allergenen"
            referencedColumns: ["recept_id"]
          },
        ]
      }
      mep_templates: {
        Row: {
          aantal: number | null
          actief: boolean
          created_at: string
          eenheid: string | null
          handeling: string | null
          id: string
          notitie: string | null
          prioriteit: number
          recipe_id: string | null
          sort_order: number
          titel: string
          updated_at: string
          vestiging: string
          weekdag: number | null
        }
        ComputedFields: never
        Insert: {
          aantal?: number | null
          actief?: boolean
          created_at?: string
          eenheid?: string | null
          handeling?: string | null
          id?: string
          notitie?: string | null
          prioriteit?: number
          recipe_id?: string | null
          sort_order?: number
          titel: string
          updated_at?: string
          vestiging: string
          weekdag?: number | null
        }
        Update: {
          aantal?: number | null
          actief?: boolean
          created_at?: string
          eenheid?: string | null
          handeling?: string | null
          id?: string
          notitie?: string | null
          prioriteit?: number
          recipe_id?: string | null
          sort_order?: number
          titel?: string
          updated_at?: string
          vestiging?: string
          weekdag?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mep_templates_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mep_templates_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "v_recept_allergenen"
            referencedColumns: ["recept_id"]
          },
        ]
      }
      midsland_print_jobs: {
        Row: {
          aangemaakt_door: string | null
          artikel_id: string | null
          bereid_op: string | null
          bron: string | null
          created_at: string
          foutmelding: string | null
          geprint_op: string | null
          herdruk_van: string | null
          id: string
          label_omschrijving: string | null
          midsland_geclaimd_op: string | null
          recipe_id: string | null
          status: string
          tht_dagen: number | null
          tht_op: string | null
          vestiging: string | null
          zpl: string
        }
        ComputedFields: never
        Insert: {
          aangemaakt_door?: string | null
          artikel_id?: string | null
          bereid_op?: string | null
          bron?: string | null
          created_at?: string
          foutmelding?: string | null
          geprint_op?: string | null
          herdruk_van?: string | null
          id?: string
          label_omschrijving?: string | null
          midsland_geclaimd_op?: string | null
          recipe_id?: string | null
          status?: string
          tht_dagen?: number | null
          tht_op?: string | null
          vestiging?: string | null
          zpl: string
        }
        Update: {
          aangemaakt_door?: string | null
          artikel_id?: string | null
          bereid_op?: string | null
          bron?: string | null
          created_at?: string
          foutmelding?: string | null
          geprint_op?: string | null
          herdruk_van?: string | null
          id?: string
          label_omschrijving?: string | null
          midsland_geclaimd_op?: string | null
          recipe_id?: string | null
          status?: string
          tht_dagen?: number | null
          tht_op?: string | null
          vestiging?: string | null
          zpl?: string
        }
        Relationships: []
      }
      migratie_logboek: {
        Row: {
          bron_id: string | null
          bron_tabel: string
          created_at: string
          id: string
          onderwerp: string
          opgelost_door: string | null
          opgelost_op: string | null
          reden: string
          ruwe_waarde: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bron_id?: string | null
          bron_tabel: string
          created_at?: string
          id?: string
          onderwerp: string
          opgelost_door?: string | null
          opgelost_op?: string | null
          reden: string
          ruwe_waarde?: string | null
          updated_at?: string
        }
        Update: {
          bron_id?: string | null
          bron_tabel?: string
          created_at?: string
          id?: string
          onderwerp?: string
          opgelost_door?: string | null
          opgelost_op?: string | null
          reden?: string
          ruwe_waarde?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      mt_actiepunten: {
        Row: {
          bijgewerkt_op: string
          deadline: string | null
          notion_page_id: string
          notion_url: string | null
          status: string | null
          wat: string
          wie: string | null
        }
        ComputedFields: never
        Insert: {
          bijgewerkt_op?: string
          deadline?: string | null
          notion_page_id: string
          notion_url?: string | null
          status?: string | null
          wat: string
          wie?: string | null
        }
        Update: {
          bijgewerkt_op?: string
          deadline?: string | null
          notion_page_id?: string
          notion_url?: string | null
          status?: string | null
          wat?: string
          wie?: string | null
        }
        Relationships: []
      }
      mt_leden: {
        Row: {
          actief: boolean
          created_at: string
          email: string
          naam: string
        }
        ComputedFields: never
        Insert: {
          actief?: boolean
          created_at?: string
          email: string
          naam: string
        }
        Update: {
          actief?: boolean
          created_at?: string
          email?: string
          naam?: string
        }
        Relationships: []
      }
      mt_punten: {
        Row: {
          id: string
          ingediend_door: string
          ingediend_email: string | null
          ingediend_naam: string | null
          ingediend_op: string
          notion_gezet_op: string | null
          notion_page_id: string | null
          punt: string
          status: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          ingediend_door?: string
          ingediend_email?: string | null
          ingediend_naam?: string | null
          ingediend_op?: string
          notion_gezet_op?: string | null
          notion_page_id?: string | null
          punt: string
          status?: string
        }
        Update: {
          id?: string
          ingediend_door?: string
          ingediend_email?: string | null
          ingediend_naam?: string | null
          ingediend_op?: string
          notion_gezet_op?: string | null
          notion_page_id?: string | null
          punt?: string
          status?: string
        }
        Relationships: []
      }
      mt_sync_status: {
        Row: {
          aantal: number | null
          laatst_gesynchroniseerd: string
          naam: string
          notitie: string | null
        }
        ComputedFields: never
        Insert: {
          aantal?: number | null
          laatst_gesynchroniseerd: string
          naam: string
          notitie?: string | null
        }
        Update: {
          aantal?: number | null
          laatst_gesynchroniseerd?: string
          naam?: string
          notitie?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          link: string | null
          location: string
          message: string
          read: boolean
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          link?: string | null
          location: string
          message: string
          read?: boolean
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          link?: string | null
          location?: string
          message?: string
          read?: boolean
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      omzet_uren: {
        Row: {
          aantal_bonnen: number
          created_at: string
          id: string
          is_demo: boolean
          omzet_excl: number
          omzet_incl: number
          updated_at: string
          uur: number
          vestiging: string
          werkdag: string
        }
        ComputedFields: never
        Insert: {
          aantal_bonnen?: number
          created_at?: string
          id?: string
          is_demo?: boolean
          omzet_excl?: number
          omzet_incl?: number
          updated_at?: string
          uur: number
          vestiging: string
          werkdag: string
        }
        Update: {
          aantal_bonnen?: number
          created_at?: string
          id?: string
          is_demo?: boolean
          omzet_excl?: number
          omzet_incl?: number
          updated_at?: string
          uur?: number
          vestiging?: string
          werkdag?: string
        }
        Relationships: []
      }
      ontvangst_backorder: {
        Row: {
          aantal: number | null
          afgehandeld_op: string | null
          artikelnummer: string
          bestel_signaal_id: string | null
          bo_sleutel: string | null
          eerst_gemeld: string
          extern_id: string | null
          id: string
          laatst_gezien: string
          leverancier_id: string
          omschrijving: string | null
          ordernummer: string | null
          verwacht_op: string | null
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          aantal?: number | null
          afgehandeld_op?: string | null
          artikelnummer: string
          bestel_signaal_id?: string | null
          bo_sleutel?: never
          eerst_gemeld?: string
          extern_id?: string | null
          id?: string
          laatst_gezien?: string
          leverancier_id: string
          omschrijving?: string | null
          ordernummer?: string | null
          verwacht_op?: string | null
          vestiging: string
        }
        Update: {
          aantal?: number | null
          afgehandeld_op?: string | null
          artikelnummer?: string
          bestel_signaal_id?: string | null
          bo_sleutel?: never
          eerst_gemeld?: string
          extern_id?: string | null
          id?: string
          laatst_gezien?: string
          leverancier_id?: string
          omschrijving?: string | null
          ordernummer?: string | null
          verwacht_op?: string | null
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "ontvangst_backorder_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      ontvangst_factuur_koppeling: {
        Row: {
          aangemaakt_op: string
          historie_id: string
          id: string
          methode: string
          ontvangst_regel_id: string
        }
        ComputedFields: never
        Insert: {
          aangemaakt_op?: string
          historie_id: string
          id?: string
          methode: string
          ontvangst_regel_id: string
        }
        Update: {
          aangemaakt_op?: string
          historie_id?: string
          id?: string
          methode?: string
          ontvangst_regel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ontvangst_factuur_koppeling_ontvangst_regel_id_fkey"
            columns: ["ontvangst_regel_id"]
            isOneToOne: false
            referencedRelation: "ontvangst_regel"
            referencedColumns: ["id"]
          },
        ]
      }
      ontvangst_instelling: {
        Row: {
          notitie: string | null
          sleutel: string
          waarde: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          notitie?: string | null
          sleutel: string
          waarde: NonNullable<Json>
        }
        Update: {
          notitie?: string | null
          sleutel?: string
          waarde?: NonNullable<Json>
        }
        Relationships: []
      }
      ontvangst_opvolging: {
        Row: {
          bijgewerkt_door: string | null
          bijgewerkt_op: string
          credit_status: string
          factuur_check: string
          factuur_ref: string | null
          notitie: string | null
          ontvangst_regel_id: string
        }
        ComputedFields: never
        Insert: {
          bijgewerkt_door?: string | null
          bijgewerkt_op?: string
          credit_status?: string
          factuur_check?: string
          factuur_ref?: string | null
          notitie?: string | null
          ontvangst_regel_id: string
        }
        Update: {
          bijgewerkt_door?: string | null
          bijgewerkt_op?: string
          credit_status?: string
          factuur_check?: string
          factuur_ref?: string | null
          notitie?: string | null
          ontvangst_regel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ontvangst_opvolging_ontvangst_regel_id_fkey"
            columns: ["ontvangst_regel_id"]
            isOneToOne: true
            referencedRelation: "ontvangst_regel"
            referencedColumns: ["id"]
          },
        ]
      }
      ontvangst_pakbon_regel: {
        Row: {
          aantal_geleverd: number | null
          aantal_pakbon: number | null
          actief: boolean
          afgesloten_door_regel: string | null
          afgesloten_op: string | null
          artikelnummer: string | null
          bijgewerkt_op: string
          eerst_gezien: string
          gewicht_kg: number | null
          id: string
          leverancier_id: string
          notitie: string | null
          notitie_type: string | null
          omschrijving: string | null
          ordernummer: string
          pakbon_datum: string | null
          regelsleutel: string
          restant_van: string[] | null
          short: number | null
          vervangt_artikelnummer: string | null
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          aantal_geleverd?: number | null
          aantal_pakbon?: number | null
          actief?: boolean
          afgesloten_door_regel?: string | null
          afgesloten_op?: string | null
          artikelnummer?: string | null
          bijgewerkt_op?: string
          eerst_gezien?: string
          gewicht_kg?: number | null
          id?: string
          leverancier_id: string
          notitie?: string | null
          notitie_type?: string | null
          omschrijving?: string | null
          ordernummer: string
          pakbon_datum?: string | null
          regelsleutel: string
          restant_van?: string[] | null
          short?: number | null
          vervangt_artikelnummer?: string | null
          vestiging: string
        }
        Update: {
          aantal_geleverd?: number | null
          aantal_pakbon?: number | null
          actief?: boolean
          afgesloten_door_regel?: string | null
          afgesloten_op?: string | null
          artikelnummer?: string | null
          bijgewerkt_op?: string
          eerst_gezien?: string
          gewicht_kg?: number | null
          id?: string
          leverancier_id?: string
          notitie?: string | null
          notitie_type?: string | null
          omschrijving?: string | null
          ordernummer?: string
          pakbon_datum?: string | null
          regelsleutel?: string
          restant_van?: string[] | null
          short?: number | null
          vervangt_artikelnummer?: string | null
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "ontvangst_pakbon_regel_afgesloten_door_regel_fkey"
            columns: ["afgesloten_door_regel"]
            isOneToOne: false
            referencedRelation: "ontvangst_regel"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ontvangst_pakbon_regel_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      ontvangst_pilot: {
        Row: {
          actief: boolean
          backorder_api: boolean
          created_at: string
          leverancier_id: string
          notitie: string | null
        }
        ComputedFields: never
        Insert: {
          actief?: boolean
          backorder_api?: boolean
          created_at?: string
          leverancier_id: string
          notitie?: string | null
        }
        Update: {
          actief?: boolean
          backorder_api?: boolean
          created_at?: string
          leverancier_id?: string
          notitie?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ontvangst_pilot_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: true
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      ontvangst_regel: {
        Row: {
          aantal: number
          afgehandeld_door: string | null
          afgehandeld_door_regel: string | null
          afgehandeld_op: string | null
          afhandeling: string | null
          ander_product: string | null
          api_niet_meer_op: string | null
          artikel_id: string | null
          artikel_vorm_id: string | null
          artikelnummer: string | null
          basis_eenheid: string | null
          besluit_door: string | null
          besluit_notitie: string | null
          besluit_op: string | null
          bestel_signaal_id: string | null
          besteld_aantal: number | null
          bron: string
          bron_vestiging: string
          controle_op: string | null
          eenheid: string | null
          extern_ordernummer: string | null
          geregistreerd_door: string | null
          geregistreerd_op: string
          id: string
          inhoud_per_verpakking: number | null
          laatste_besluit: string | null
          leverancier_id: string | null
          levering_id: string
          nog_verwachten_tot: string | null
          omschrijving: string
          ontvangen_op: string
          opmerking: string | null
          opnieuw_besteld_op: string | null
          pakbon_regel_id: string | null
          rest_bron: string | null
          rest_notitie: string | null
          sleutel: string
          telt_voorraad: boolean | null
          uitkomst: string
          vervallen_op: string | null
          vervangen_door: string | null
          verwacht_op: string | null
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          aantal: number
          afgehandeld_door?: string | null
          afgehandeld_door_regel?: string | null
          afgehandeld_op?: string | null
          afhandeling?: string | null
          ander_product?: string | null
          api_niet_meer_op?: string | null
          artikel_id?: string | null
          artikel_vorm_id?: string | null
          artikelnummer?: string | null
          basis_eenheid?: string | null
          besluit_door?: string | null
          besluit_notitie?: string | null
          besluit_op?: string | null
          bestel_signaal_id?: string | null
          besteld_aantal?: number | null
          bron: string
          bron_vestiging: string
          controle_op?: string | null
          eenheid?: string | null
          extern_ordernummer?: string | null
          geregistreerd_door?: string | null
          geregistreerd_op?: string
          id?: string
          inhoud_per_verpakking?: number | null
          laatste_besluit?: string | null
          leverancier_id?: string | null
          levering_id: string
          nog_verwachten_tot?: string | null
          omschrijving: string
          ontvangen_op: string
          opmerking?: string | null
          opnieuw_besteld_op?: string | null
          pakbon_regel_id?: string | null
          rest_bron?: string | null
          rest_notitie?: string | null
          sleutel: string
          telt_voorraad?: never
          uitkomst: string
          vervallen_op?: string | null
          vervangen_door?: string | null
          verwacht_op?: string | null
          vestiging: string
        }
        Update: {
          aantal?: number
          afgehandeld_door?: string | null
          afgehandeld_door_regel?: string | null
          afgehandeld_op?: string | null
          afhandeling?: string | null
          ander_product?: string | null
          api_niet_meer_op?: string | null
          artikel_id?: string | null
          artikel_vorm_id?: string | null
          artikelnummer?: string | null
          basis_eenheid?: string | null
          besluit_door?: string | null
          besluit_notitie?: string | null
          besluit_op?: string | null
          bestel_signaal_id?: string | null
          besteld_aantal?: number | null
          bron?: string
          bron_vestiging?: string
          controle_op?: string | null
          eenheid?: string | null
          extern_ordernummer?: string | null
          geregistreerd_door?: string | null
          geregistreerd_op?: string
          id?: string
          inhoud_per_verpakking?: number | null
          laatste_besluit?: string | null
          leverancier_id?: string | null
          levering_id?: string
          nog_verwachten_tot?: string | null
          omschrijving?: string
          ontvangen_op?: string
          opmerking?: string | null
          opnieuw_besteld_op?: string | null
          pakbon_regel_id?: string | null
          rest_bron?: string | null
          rest_notitie?: string | null
          sleutel?: string
          telt_voorraad?: never
          uitkomst?: string
          vervallen_op?: string | null
          vervangen_door?: string | null
          verwacht_op?: string | null
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "ontvangst_regel_afgehandeld_door_regel_fkey"
            columns: ["afgehandeld_door_regel"]
            isOneToOne: false
            referencedRelation: "ontvangst_regel"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ontvangst_regel_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ontvangst_regel_pakbon_regel_id_fkey"
            columns: ["pakbon_regel_id"]
            isOneToOne: false
            referencedRelation: "ontvangst_pakbon_regel"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ontvangst_regel_vervangen_door_fkey"
            columns: ["vervangen_door"]
            isOneToOne: false
            referencedRelation: "ontvangst_regel"
            referencedColumns: ["id"]
          },
        ]
      }
      personeel_history: {
        Row: {
          count: number
          created_at: string
          date: string
          id: string
          location_id: string | null
          team_name: string
        }
        ComputedFields: never
        Insert: {
          count: number
          created_at?: string
          date: string
          id?: string
          location_id?: string | null
          team_name: string
        }
        Update: {
          count?: number
          created_at?: string
          date?: string
          id?: string
          location_id?: string | null
          team_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "personeel_history_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "personeel_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      personeel_housing: {
        Row: {
          address: string | null
          capacity: number | null
          color: string
          contact_name: string | null
          cost_per_month: number | null
          created_at: string
          description: string | null
          facilities: string[]
          id: string
          name: string
          notes: string | null
          room_size_m2: number | null
          rooms: number | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          capacity?: number | null
          color?: string
          contact_name?: string | null
          cost_per_month?: number | null
          created_at?: string
          description?: string | null
          facilities?: string[]
          id?: string
          name: string
          notes?: string | null
          room_size_m2?: number | null
          rooms?: number | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          address?: string | null
          capacity?: number | null
          color?: string
          contact_name?: string | null
          cost_per_month?: number | null
          created_at?: string
          description?: string | null
          facilities?: string[]
          id?: string
          name?: string
          notes?: string | null
          room_size_m2?: number | null
          rooms?: number | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      personeel_locations: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      personeel_people: {
        Row: {
          competence: string | null
          created_at: string
          days_per_week: number | null
          deleted_at: string | null
          end_date: string
          housing_id: string | null
          housing_not_needed: boolean
          id: string
          location_id: string | null
          name: string
          notes: string | null
          pay: string | null
          room_id: string | null
          start_date: string
          team_id: string | null
          updated_at: string
          updated_by: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          competence?: string | null
          created_at?: string
          days_per_week?: number | null
          deleted_at?: string | null
          end_date: string
          housing_id?: string | null
          housing_not_needed?: boolean
          id?: string
          location_id?: string | null
          name: string
          notes?: string | null
          pay?: string | null
          room_id?: string | null
          start_date: string
          team_id?: string | null
          updated_at?: string
          updated_by?: string | null
          user_id?: string | null
        }
        Update: {
          competence?: string | null
          created_at?: string
          days_per_week?: number | null
          deleted_at?: string | null
          end_date?: string
          housing_id?: string | null
          housing_not_needed?: boolean
          id?: string
          location_id?: string | null
          name?: string
          notes?: string | null
          pay?: string | null
          room_id?: string | null
          start_date?: string
          team_id?: string | null
          updated_at?: string
          updated_by?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "personeel_people_housing_id_fkey"
            columns: ["housing_id"]
            isOneToOne: false
            referencedRelation: "personeel_housing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personeel_people_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "personeel_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personeel_people_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "personeel_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personeel_people_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "personeel_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      personeel_people_locations: {
        Row: {
          created_at: string
          id: string
          location_id: string
          person_id: string
          team_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          location_id: string
          person_id: string
          team_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          location_id?: string
          person_id?: string
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "personeel_people_locations_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "personeel_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personeel_people_locations_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "personeel_people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personeel_people_locations_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "personeel_people_full"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personeel_people_locations_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "personeel_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      personeel_rooms: {
        Row: {
          capacity: number
          cost_per_person: number | null
          cost_private: number | null
          created_at: string
          housing_id: string
          id: string
          name: string
          notes: string | null
          size_m2: number | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          capacity?: number
          cost_per_person?: number | null
          cost_private?: number | null
          created_at?: string
          housing_id: string
          id?: string
          name: string
          notes?: string | null
          size_m2?: number | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          capacity?: number
          cost_per_person?: number | null
          cost_private?: number | null
          created_at?: string
          housing_id?: string
          id?: string
          name?: string
          notes?: string | null
          size_m2?: number | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "personeel_rooms_housing_id_fkey"
            columns: ["housing_id"]
            isOneToOne: false
            referencedRelation: "personeel_housing"
            referencedColumns: ["id"]
          },
        ]
      }
      personeel_teams: {
        Row: {
          created_at: string
          function_group: string | null
          id: string
          location_id: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          function_group?: string | null
          id?: string
          location_id: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          function_group?: string | null
          id?: string
          location_id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "personeel_teams_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "personeel_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      prijs_waarneming: {
        Row: {
          artikel_id: string | null
          artikelnummer: string | null
          basis_eenheid: string | null
          bron: string
          created_at: string
          eenheid: string | null
          geverifieerd: boolean
          id: string
          inhoud: number | null
          leverancier_id: string | null
          leverancier_naam: string
          naam: string
          prijs_excl: number
          prijs_per_basis: number | null
          verpakking: string | null
          vestiging: string | null
          waargenomen_op: string
        }
        ComputedFields: never
        Insert: {
          artikel_id?: string | null
          artikelnummer?: string | null
          basis_eenheid?: string | null
          bron: string
          created_at?: string
          eenheid?: string | null
          geverifieerd?: boolean
          id?: string
          inhoud?: number | null
          leverancier_id?: string | null
          leverancier_naam: string
          naam: string
          prijs_excl: number
          prijs_per_basis?: number | null
          verpakking?: string | null
          vestiging?: string | null
          waargenomen_op: string
        }
        Update: {
          artikel_id?: string | null
          artikelnummer?: string | null
          basis_eenheid?: string | null
          bron?: string
          created_at?: string
          eenheid?: string | null
          geverifieerd?: boolean
          id?: string
          inhoud?: number | null
          leverancier_id?: string | null
          leverancier_naam?: string
          naam?: string
          prijs_excl?: number
          prijs_per_basis?: number | null
          verpakking?: string | null
          vestiging?: string | null
          waargenomen_op?: string
        }
        Relationships: [
          {
            foreignKeyName: "prijs_waarneming_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prijs_waarneming_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prijs_waarneming_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      print_bridge_status: {
        Row: {
          laatste_claim: string | null
          laatste_print: string | null
          updated_at: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          laatste_claim?: string | null
          laatste_print?: string | null
          updated_at?: string
          vestiging: string
        }
        Update: {
          laatste_claim?: string | null
          laatste_print?: string | null
          updated_at?: string
          vestiging?: string
        }
        Relationships: []
      }
      print_jobs: {
        Row: {
          aangemaakt_door: string | null
          artikel_id: string | null
          bereid_op: string | null
          bron: string | null
          created_at: string
          foutmelding: string | null
          geprint_op: string | null
          herdruk_van: string | null
          id: string
          label_omschrijving: string | null
          recipe_id: string | null
          status: string
          tht_dagen: number | null
          tht_op: string | null
          vestiging: string | null
          zpl: string
        }
        ComputedFields: never
        Insert: {
          aangemaakt_door?: string | null
          artikel_id?: string | null
          bereid_op?: string | null
          bron?: string | null
          created_at?: string
          foutmelding?: string | null
          geprint_op?: string | null
          herdruk_van?: string | null
          id?: string
          label_omschrijving?: string | null
          recipe_id?: string | null
          status?: string
          tht_dagen?: number | null
          tht_op?: string | null
          vestiging?: string | null
          zpl: string
        }
        Update: {
          aangemaakt_door?: string | null
          artikel_id?: string | null
          bereid_op?: string | null
          bron?: string | null
          created_at?: string
          foutmelding?: string | null
          geprint_op?: string | null
          herdruk_van?: string | null
          id?: string
          label_omschrijving?: string | null
          recipe_id?: string | null
          status?: string
          tht_dagen?: number | null
          tht_op?: string | null
          vestiging?: string | null
          zpl?: string
        }
        Relationships: [
          {
            foreignKeyName: "print_jobs_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "print_jobs_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "print_jobs_herdruk_van_fkey"
            columns: ["herdruk_van"]
            isOneToOne: false
            referencedRelation: "print_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "print_jobs_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "print_jobs_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "v_recept_allergenen"
            referencedColumns: ["recept_id"]
          },
        ]
      }
      productie_batches: {
        Row: {
          batch_nummer: string
          created_at: string
          eenheid: string | null
          geproduceerd_door: string | null
          hoeveelheid: number | null
          houdbaar_tot: string | null
          id: string
          methode_id: string | null
          notitie: string | null
          omschrijving: string | null
          productie_datum: string
          recept_id: string | null
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          batch_nummer: string
          created_at?: string
          eenheid?: string | null
          geproduceerd_door?: string | null
          hoeveelheid?: number | null
          houdbaar_tot?: string | null
          id?: string
          methode_id?: string | null
          notitie?: string | null
          omschrijving?: string | null
          productie_datum?: string
          recept_id?: string | null
          vestiging: string
        }
        Update: {
          batch_nummer?: string
          created_at?: string
          eenheid?: string | null
          geproduceerd_door?: string | null
          hoeveelheid?: number | null
          houdbaar_tot?: string | null
          id?: string
          methode_id?: string | null
          notitie?: string | null
          omschrijving?: string | null
          productie_datum?: string
          recept_id?: string | null
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "productie_batches_methode_id_fkey"
            columns: ["methode_id"]
            isOneToOne: false
            referencedRelation: "halffabricaat_methodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "productie_batches_recept_id_fkey"
            columns: ["recept_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "productie_batches_recept_id_fkey"
            columns: ["recept_id"]
            isOneToOne: false
            referencedRelation: "v_recept_allergenen"
            referencedColumns: ["recept_id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          date_of_birth: string | null
          emergency_contact: string | null
          first_name: string
          id: string
          last_name: string
          mag_cijfers_zien: boolean
          mag_loonkosten_zien: boolean
          nationality: string | null
          phone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          date_of_birth?: string | null
          emergency_contact?: string | null
          first_name?: string
          id?: string
          last_name?: string
          mag_cijfers_zien?: boolean
          mag_loonkosten_zien?: boolean
          nationality?: string | null
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          date_of_birth?: string | null
          emergency_contact?: string | null
          first_name?: string
          id?: string
          last_name?: string
          mag_cijfers_zien?: boolean
          mag_loonkosten_zien?: boolean
          nationality?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      recept_ingredienten: {
        Row: {
          created_at: string
          eenheid: string | null
          eenheid_id: string | null
          hoeveelheid: string | null
          hoeveelheid_num: number | null
          id: string
          ingredient_id: string | null
          naam: string
          recept_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          eenheid?: string | null
          eenheid_id?: string | null
          hoeveelheid?: string | null
          hoeveelheid_num?: number | null
          id?: string
          ingredient_id?: string | null
          naam: string
          recept_id: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          eenheid?: string | null
          eenheid_id?: string | null
          hoeveelheid?: string | null
          hoeveelheid_num?: number | null
          id?: string
          ingredient_id?: string | null
          naam?: string
          recept_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "recept_ingredienten_eenheid_id_fkey"
            columns: ["eenheid_id"]
            isOneToOne: false
            referencedRelation: "eenheden"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recept_ingredienten_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recept_ingredienten_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recept_ingredienten_recept_id_fkey"
            columns: ["recept_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recept_ingredienten_recept_id_fkey"
            columns: ["recept_id"]
            isOneToOne: false
            referencedRelation: "v_recept_allergenen"
            referencedColumns: ["recept_id"]
          },
        ]
      }
      recept_locaties: {
        Row: {
          created_at: string
          id: string
          is_actief: boolean
          recept_id: string
          updated_at: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_actief?: boolean
          recept_id: string
          updated_at?: string
          vestiging: string
        }
        Update: {
          created_at?: string
          id?: string
          is_actief?: boolean
          recept_id?: string
          updated_at?: string
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "recept_locaties_recept_id_fkey"
            columns: ["recept_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recept_locaties_recept_id_fkey"
            columns: ["recept_id"]
            isOneToOne: false
            referencedRelation: "v_recept_allergenen"
            referencedColumns: ["recept_id"]
          },
        ]
      }
      recipe_steps: {
        Row: {
          created_at: string | null
          duration_minutes: number | null
          id: string
          instruction: string
          recipe_id: string
          step_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          duration_minutes?: number | null
          id?: string
          instruction: string
          recipe_id: string
          step_number: number
        }
        Update: {
          created_at?: string | null
          duration_minutes?: number | null
          id?: string
          instruction?: string
          recipe_id?: string
          step_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "recipe_steps_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_steps_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "v_recept_allergenen"
            referencedColumns: ["recept_id"]
          },
        ]
      }
      recipes: {
        Row: {
          allergenen_extra: Database["public"]["Enums"]["allergen"][]
          allergenen_notitie: string | null
          allergenen_uitgesloten: Database["public"]["Enums"]["allergen"][]
          arbeid_minuten: number | null
          bereiding: string | null
          category: string
          created_at: string | null
          created_by: string
          description: string | null
          foto_url: string | null
          id: string
          is_gearchiveerd: boolean
          location: string | null
          name: string
          porties: number | null
          prep_time_minutes: number | null
          tht_dagen: number
          type: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          allergenen_extra?: Database["public"]["Enums"]["allergen"][]
          allergenen_notitie?: string | null
          allergenen_uitgesloten?: Database["public"]["Enums"]["allergen"][]
          arbeid_minuten?: number | null
          bereiding?: string | null
          category: string
          created_at?: string | null
          created_by?: string
          description?: string | null
          foto_url?: string | null
          id?: string
          is_gearchiveerd?: boolean
          location?: string | null
          name: string
          porties?: number | null
          prep_time_minutes?: number | null
          tht_dagen?: number
          type?: string
          updated_at?: string | null
        }
        Update: {
          allergenen_extra?: Database["public"]["Enums"]["allergen"][]
          allergenen_notitie?: string | null
          allergenen_uitgesloten?: Database["public"]["Enums"]["allergen"][]
          arbeid_minuten?: number | null
          bereiding?: string | null
          category?: string
          created_at?: string | null
          created_by?: string
          description?: string | null
          foto_url?: string | null
          id?: string
          is_gearchiveerd?: boolean
          location?: string | null
          name?: string
          porties?: number | null
          prep_time_minutes?: number | null
          tht_dagen?: number
          type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      schedules: {
        Row: {
          break_minutes: number | null
          created_at: string
          created_by: string | null
          date: string
          end_time: string
          id: string
          location: string
          notes: string | null
          shift_type: string | null
          start_time: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          break_minutes?: number | null
          created_at?: string
          created_by?: string | null
          date: string
          end_time: string
          id?: string
          location: string
          notes?: string | null
          shift_type?: string | null
          start_time: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          break_minutes?: number | null
          created_at?: string
          created_by?: string | null
          date?: string
          end_time?: string
          id?: string
          location?: string
          notes?: string | null
          shift_type?: string | null
          start_time?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sent_documents: {
        Row: {
          acknowledged_at: string | null
          application_id: string
          channel: string
          document_url: string | null
          generated_content: string
          id: string
          sent_at: string
          sent_by: string | null
          template_id: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          application_id: string
          channel: string
          document_url?: string | null
          generated_content: string
          id?: string
          sent_at?: string
          sent_by?: string | null
          template_id: string
        }
        Update: {
          acknowledged_at?: string | null
          application_id?: string
          channel?: string
          document_url?: string | null
          generated_content?: string
          id?: string
          sent_at?: string
          sent_by?: string | null
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sent_documents_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sent_documents_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "document_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      shift_swap_requests: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          id: string
          message: string | null
          requester_id: string
          schedule_id: string
          status: string
          target_schedule_id: string | null
          target_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          message?: string | null
          requester_id: string
          schedule_id: string
          status?: string
          target_schedule_id?: string | null
          target_user_id: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          message?: string | null
          requester_id?: string
          schedule_id?: string
          status?: string
          target_schedule_id?: string | null
          target_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shift_swap_requests_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "schedules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_swap_requests_target_schedule_id_fkey"
            columns: ["target_schedule_id"]
            isOneToOne: false
            referencedRelation: "schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_members: {
        Row: {
          active: boolean
          created_at: string | null
          created_by: string
          id: string
          location: string
          name: string
          role: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string | null
          created_by: string
          id?: string
          location: string
          name: string
          role?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string | null
          created_by?: string
          id?: string
          location?: string
          name?: string
          role?: string | null
        }
        Relationships: []
      }
      sticker_producten: {
        Row: {
          artikel_id: string | null
          created_at: string
          id: string
          keer_geprint: number
          laatst_geprint: string
          laatst_tht_dagen: number | null
          laatst_type: string | null
          naam: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          artikel_id?: string | null
          created_at?: string
          id?: string
          keer_geprint?: number
          laatst_geprint?: string
          laatst_tht_dagen?: number | null
          laatst_type?: string | null
          naam: string
          vestiging?: string
        }
        Update: {
          artikel_id?: string | null
          created_at?: string
          id?: string
          keer_geprint?: number
          laatst_geprint?: string
          laatst_tht_dagen?: number | null
          laatst_type?: string | null
          naam?: string
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "sticker_producten_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sticker_producten_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      sync_leases: {
        Row: {
          bron: string
          expires_at: string | null
          holder: string | null
          lease_token: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bron: string
          expires_at?: string | null
          holder?: string | null
          lease_token?: string | null
          updated_at?: string
        }
        Update: {
          bron?: string
          expires_at?: string | null
          holder?: string | null
          lease_token?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      sync_runs: {
        Row: {
          bonnen_verwerkt: number | null
          bron: string
          details: Json | null
          foutmelding: string | null
          gestart_op: string
          id: string
          klaar_op: string | null
          periode_tot: string | null
          periode_van: string | null
          state: Json | null
          status: string
          type: string
          vestiging: string | null
        }
        ComputedFields: never
        Insert: {
          bonnen_verwerkt?: number | null
          bron?: string
          details?: Json | null
          foutmelding?: string | null
          gestart_op?: string
          id?: string
          klaar_op?: string | null
          periode_tot?: string | null
          periode_van?: string | null
          state?: Json | null
          status?: string
          type: string
          vestiging?: string | null
        }
        Update: {
          bonnen_verwerkt?: number | null
          bron?: string
          details?: Json | null
          foutmelding?: string | null
          gestart_op?: string
          id?: string
          klaar_op?: string | null
          periode_tot?: string | null
          periode_van?: string | null
          state?: Json | null
          status?: string
          type?: string
          vestiging?: string | null
        }
        Relationships: []
      }
      taak_vervolg_config: {
        Row: {
          bijgewerkt_door: string | null
          created_at: string
          eindactie: string | null
          id: string
          instructie: string | null
          stap_koelcel: boolean
          stap_magazijn: boolean
          stap_vriezer: boolean
          taak_sleutel: string
          updated_at: string
          vervolg_als_op: string | null
          vervolgactie: string
          vestiging: string | null
        }
        ComputedFields: never
        Insert: {
          bijgewerkt_door?: string | null
          created_at?: string
          eindactie?: string | null
          id?: string
          instructie?: string | null
          stap_koelcel?: boolean
          stap_magazijn?: boolean
          stap_vriezer?: boolean
          taak_sleutel: string
          updated_at?: string
          vervolg_als_op?: string | null
          vervolgactie?: string
          vestiging?: string | null
        }
        Update: {
          bijgewerkt_door?: string | null
          created_at?: string
          eindactie?: string | null
          id?: string
          instructie?: string | null
          stap_koelcel?: boolean
          stap_magazijn?: boolean
          stap_vriezer?: boolean
          taak_sleutel?: string
          updated_at?: string
          vervolg_als_op?: string | null
          vervolgactie?: string
          vestiging?: string | null
        }
        Relationships: []
      }
      tazza_tussenweg_staat: {
        Row: {
          gestopt: string | null
          open_dagen: string[]
          updated_at: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          gestopt?: string | null
          open_dagen?: string[]
          updated_at?: string
          vestiging: string
        }
        Update: {
          gestopt?: string | null
          open_dagen?: string[]
          updated_at?: string
          vestiging?: string
        }
        Relationships: []
      }
      telronde_regels: {
        Row: {
          artikel_id: string
          conversie_ontbreekt: boolean
          created_at: string
          eenheid_id: string | null
          geteld_aantal: number
          geteld_basis: number | null
          id: string
          telronde_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          artikel_id: string
          conversie_ontbreekt?: boolean
          created_at?: string
          eenheid_id?: string | null
          geteld_aantal?: number
          geteld_basis?: number | null
          id?: string
          telronde_id: string
          updated_at?: string
        }
        Update: {
          artikel_id?: string
          conversie_ontbreekt?: boolean
          created_at?: string
          eenheid_id?: string | null
          geteld_aantal?: number
          geteld_basis?: number | null
          id?: string
          telronde_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "telronde_regels_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telronde_regels_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telronde_regels_eenheid_id_fkey"
            columns: ["eenheid_id"]
            isOneToOne: false
            referencedRelation: "eenheden"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telronde_regels_telronde_id_fkey"
            columns: ["telronde_id"]
            isOneToOne: false
            referencedRelation: "telrondes"
            referencedColumns: ["id"]
          },
        ]
      }
      telrondes: {
        Row: {
          aangemaakt_door: string | null
          afgerond_door: string | null
          afgerond_op: string | null
          bron_vestiging: string | null
          created_at: string
          datum: string
          deleted_at: string | null
          id: string
          leverancier_id: string | null
          route_type: string
          status: string
          updated_at: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          aangemaakt_door?: string | null
          afgerond_door?: string | null
          afgerond_op?: string | null
          bron_vestiging?: string | null
          created_at?: string
          datum?: string
          deleted_at?: string | null
          id?: string
          leverancier_id?: string | null
          route_type: string
          status?: string
          updated_at?: string
          vestiging: string
        }
        Update: {
          aangemaakt_door?: string | null
          afgerond_door?: string | null
          afgerond_op?: string | null
          bron_vestiging?: string | null
          created_at?: string
          datum?: string
          deleted_at?: string | null
          id?: string
          leverancier_id?: string | null
          route_type?: string
          status?: string
          updated_at?: string
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "telrondes_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      terschelling_events: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          last_seen_at: string
          location: string | null
          name: string
          source_url: string | null
          start_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          last_seen_at?: string
          location?: string | null
          name: string
          source_url?: string | null
          start_date: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          last_seen_at?: string
          location?: string | null
          name?: string
          source_url?: string | null
          start_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      ticket_comments: {
        Row: {
          aangemaakt_op: string
          auteur_id: string | null
          auteur_naam: string | null
          auteur_user_id: string | null
          id: string
          tekst: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          aangemaakt_op?: string
          auteur_id?: string | null
          auteur_naam?: string | null
          auteur_user_id?: string | null
          id?: string
          tekst: string
          ticket_id: string
        }
        Update: {
          aangemaakt_op?: string
          auteur_id?: string | null
          auteur_naam?: string | null
          auteur_user_id?: string | null
          id?: string
          tekst?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_comments_auteur_id_fkey"
            columns: ["auteur_id"]
            isOneToOne: false
            referencedRelation: "maintenance_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_comments_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "maintenance_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      time_registrations: {
        Row: {
          approved_by: string | null
          break_taken_minutes: number | null
          clock_in: string
          clock_out: string | null
          created_at: string
          id: string
          location: string
          schedule_id: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          break_taken_minutes?: number | null
          clock_in: string
          clock_out?: string | null
          created_at?: string
          id?: string
          location: string
          schedule_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          approved_by?: string | null
          break_taken_minutes?: number | null
          clock_in?: string
          clock_out?: string | null
          created_at?: string
          id?: string
          location?: string
          schedule_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_registrations_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      uren_dagen: {
        Row: {
          created_at: string
          eitje_omzet_dag: number | null
          geplande_uren: number
          gewerkte_uren: number
          id: string
          is_demo: boolean
          loonkosten: number | null
          loonkosten_bron: string | null
          updated_at: string
          vestiging: string
          werkdag: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          eitje_omzet_dag?: number | null
          geplande_uren?: number
          gewerkte_uren?: number
          id?: string
          is_demo?: boolean
          loonkosten?: number | null
          loonkosten_bron?: string | null
          updated_at?: string
          vestiging: string
          werkdag: string
        }
        Update: {
          created_at?: string
          eitje_omzet_dag?: number | null
          geplande_uren?: number
          gewerkte_uren?: number
          id?: string
          is_demo?: boolean
          loonkosten?: number | null
          loonkosten_bron?: string | null
          updated_at?: string
          vestiging?: string
          werkdag?: string
        }
        Relationships: []
      }
      uren_shifts: {
        Row: {
          bron: string
          created_at: string
          eind_ts: string
          eitje_shift_id: string
          eitje_user_id: string | null
          id: string
          is_demo: boolean
          pauze_min: number
          start_ts: string
          team_id: string | null
          updated_at: string
          uurloon_bron: string | null
          vestiging: string
          werkdag: string
        }
        ComputedFields: never
        Insert: {
          bron: string
          created_at?: string
          eind_ts: string
          eitje_shift_id: string
          eitje_user_id?: string | null
          id?: string
          is_demo?: boolean
          pauze_min?: number
          start_ts: string
          team_id?: string | null
          updated_at?: string
          uurloon_bron?: string | null
          vestiging: string
          werkdag: string
        }
        Update: {
          bron?: string
          created_at?: string
          eind_ts?: string
          eitje_shift_id?: string
          eitje_user_id?: string | null
          id?: string
          is_demo?: boolean
          pauze_min?: number
          start_ts?: string
          team_id?: string | null
          updated_at?: string
          uurloon_bron?: string | null
          vestiging?: string
          werkdag?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          contract_type: string | null
          created_at: string | null
          hired_date: string | null
          id: string
          is_active: boolean
          location: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contract_type?: string | null
          created_at?: string | null
          hired_date?: string | null
          id?: string
          is_active?: boolean
          location: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          contract_type?: string | null
          created_at?: string | null
          hired_date?: string | null
          id?: string
          is_active?: boolean
          location?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verbruik_opslag_groep: {
        Row: {
          besteleenheden: string[] | null
          bijgewerkt_op: string
          categorieen: string[]
          groep: string
          naam: string
          notitie: string | null
          opslag_pct: number
        }
        ComputedFields: never
        Insert: {
          besteleenheden?: string[] | null
          bijgewerkt_op?: string
          categorieen?: string[]
          groep: string
          naam: string
          notitie?: string | null
          opslag_pct: number
        }
        Update: {
          besteleenheden?: string[] | null
          bijgewerkt_op?: string
          categorieen?: string[]
          groep?: string
          naam?: string
          notitie?: string | null
          opslag_pct?: number
        }
        Relationships: []
      }
      vestiging_google_dag: {
        Row: {
          bron: string
          datum: string
          is_open: boolean
          opgehaald_op: string
          place_id: string | null
          tijden: string | null
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          bron?: string
          datum: string
          is_open: boolean
          opgehaald_op?: string
          place_id?: string | null
          tijden?: string | null
          vestiging: string
        }
        Update: {
          bron?: string
          datum?: string
          is_open?: boolean
          opgehaald_op?: string
          place_id?: string | null
          tijden?: string | null
          vestiging?: string
        }
        Relationships: []
      }
      vestiging_instellingen: {
        Row: {
          drukte_modus: string
          updated_at: string
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          drukte_modus?: string
          updated_at?: string
          vestiging: string
        }
        Update: {
          drukte_modus?: string
          updated_at?: string
          vestiging?: string
        }
        Relationships: []
      }
      vestiging_opendagen: {
        Row: {
          is_open: boolean
          updated_at: string
          vestiging: string
          weekdag: number
        }
        ComputedFields: never
        Insert: {
          is_open?: boolean
          updated_at?: string
          vestiging: string
          weekdag: number
        }
        Update: {
          is_open?: boolean
          updated_at?: string
          vestiging?: string
          weekdag?: number
        }
        Relationships: []
      }
      vestiging_sluitdatums: {
        Row: {
          created_at: string
          datum: string
          id: string
          is_open_uitzondering: boolean
          reden: string | null
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          datum: string
          id?: string
          is_open_uitzondering?: boolean
          reden?: string | null
          vestiging: string
        }
        Update: {
          created_at?: string
          datum?: string
          id?: string
          is_open_uitzondering?: boolean
          reden?: string | null
          vestiging?: string
        }
        Relationships: []
      }
      voorraad_artikel: {
        Row: {
          actief: boolean
          artikel_id: string | null
          bestelbuffer: number
          created_at: string
          id: string
          naam: string
          notitie: string | null
          opslag_groep: string | null
          opslagplekken: NonNullable<Json>
          tel_eenheid: string
          tel_inhoud_basis: number | null
          tel_inhoud_eenheid: string | null
          telmoment: string
          telrol: string
          verbruiksopslag_pct: number
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          actief?: boolean
          artikel_id?: string | null
          bestelbuffer?: number
          created_at?: string
          id?: string
          naam: string
          notitie?: string | null
          opslag_groep?: string | null
          opslagplekken: NonNullable<Json>
          tel_eenheid: string
          tel_inhoud_basis?: number | null
          tel_inhoud_eenheid?: string | null
          telmoment?: string
          telrol?: string
          verbruiksopslag_pct?: number
          vestiging: string
        }
        Update: {
          actief?: boolean
          artikel_id?: string | null
          bestelbuffer?: number
          created_at?: string
          id?: string
          naam?: string
          notitie?: string | null
          opslag_groep?: string | null
          opslagplekken?: NonNullable<Json>
          tel_eenheid?: string
          tel_inhoud_basis?: number | null
          tel_inhoud_eenheid?: string | null
          telmoment?: string
          telrol?: string
          verbruiksopslag_pct?: number
          vestiging?: string
        }
        Relationships: [
          {
            foreignKeyName: "voorraad_artikel_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_artikel_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_artikel_opslag_groep_fkey"
            columns: ["opslag_groep"]
            isOneToOne: false
            referencedRelation: "verbruik_opslag_groep"
            referencedColumns: ["groep"]
          },
        ]
      }
      voorraad_correctie: {
        Row: {
          bron_ref: string
          created_at: string
          datum: string
          hoeveelheid: number
          id: string
          notitie: string
          soort: string
          voorraad_artikel_id: string
        }
        ComputedFields: never
        Insert: {
          bron_ref: string
          created_at?: string
          datum: string
          hoeveelheid: number
          id?: string
          notitie: string
          soort: string
          voorraad_artikel_id: string
        }
        Update: {
          bron_ref?: string
          created_at?: string
          datum?: string
          hoeveelheid?: number
          id?: string
          notitie?: string
          soort?: string
          voorraad_artikel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voorraad_correctie_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "v_voorraad_stand"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_correctie_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "voorraad_artikel"
            referencedColumns: ["id"]
          },
        ]
      }
      voorraad_lades: {
        Row: {
          actief: boolean
          created_at: string
          id: string
          kolom: number
          naam: string
          plek: string
          rij: number
          rol: string
          updated_at: string
          vestiging: string
          volgorde: number
        }
        ComputedFields: never
        Insert: {
          actief?: boolean
          created_at?: string
          id?: string
          kolom: number
          naam: string
          plek?: string
          rij: number
          rol?: string
          updated_at?: string
          vestiging: string
          volgorde?: number
        }
        Update: {
          actief?: boolean
          created_at?: string
          id?: string
          kolom?: number
          naam?: string
          plek?: string
          rij?: number
          rol?: string
          updated_at?: string
          vestiging?: string
          volgorde?: number
        }
        Relationships: []
      }
      voorraad_ontvangst_koppeling: {
        Row: {
          artikel_id: string | null
          factor: number
          id: string
          leverancier_naam: string
          naam_patroon: string
          uitsluit_patroon: string | null
          voorraad_artikel_id: string
        }
        ComputedFields: never
        Insert: {
          artikel_id?: string | null
          factor: number
          id?: string
          leverancier_naam?: string
          naam_patroon: string
          uitsluit_patroon?: string | null
          voorraad_artikel_id: string
        }
        Update: {
          artikel_id?: string | null
          factor?: number
          id?: string
          leverancier_naam?: string
          naam_patroon?: string
          uitsluit_patroon?: string | null
          voorraad_artikel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voorraad_ontvangst_koppeling_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_ontvangst_koppeling_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_ontvangst_koppeling_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "v_voorraad_stand"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_ontvangst_koppeling_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "voorraad_artikel"
            referencedColumns: ["id"]
          },
        ]
      }
      voorraad_periode: {
        Row: {
          begin: number
          begin_telling_id: string
          begindatum: string
          bijgewerkt_op: string
          correcties: number
          eind: number
          eind_telling_id: string
          einddatum: string
          id: string
          kassa: number
          ontvangen: number
          onverklaard: number
          pct_van_kassa: number | null
          volledig: boolean
          voorraad_artikel_id: string
        }
        ComputedFields: never
        Insert: {
          begin: number
          begin_telling_id: string
          begindatum: string
          bijgewerkt_op?: string
          correcties: number
          eind: number
          eind_telling_id: string
          einddatum: string
          id?: string
          kassa: number
          ontvangen: number
          onverklaard: number
          pct_van_kassa?: number | null
          volledig: boolean
          voorraad_artikel_id: string
        }
        Update: {
          begin?: number
          begin_telling_id?: string
          begindatum?: string
          bijgewerkt_op?: string
          correcties?: number
          eind?: number
          eind_telling_id?: string
          einddatum?: string
          id?: string
          kassa?: number
          ontvangen?: number
          onverklaard?: number
          pct_van_kassa?: number | null
          volledig?: boolean
          voorraad_artikel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voorraad_periode_begin_telling_id_fkey"
            columns: ["begin_telling_id"]
            isOneToOne: false
            referencedRelation: "voorraad_telling"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_periode_eind_telling_id_fkey"
            columns: ["eind_telling_id"]
            isOneToOne: false
            referencedRelation: "voorraad_telling"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_periode_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "v_voorraad_stand"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_periode_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "voorraad_artikel"
            referencedColumns: ["id"]
          },
        ]
      }
      voorraad_telling: {
        Row: {
          berekend_op_moment: number | null
          betrouwbaar: boolean
          bron_ref: string
          datum: string
          geteld_door: string | null
          geteld_op: string
          hertelling_van: string | null
          id: string
          moment: string
          per_plek: NonNullable<Json>
          totaal: number
          voorraad_artikel_id: string
        }
        ComputedFields: never
        Insert: {
          berekend_op_moment?: number | null
          betrouwbaar?: boolean
          bron_ref: string
          datum: string
          geteld_door?: string | null
          geteld_op?: string
          hertelling_van?: string | null
          id?: string
          moment: string
          per_plek: NonNullable<Json>
          totaal: number
          voorraad_artikel_id: string
        }
        Update: {
          berekend_op_moment?: number | null
          betrouwbaar?: boolean
          bron_ref?: string
          datum?: string
          geteld_door?: string | null
          geteld_op?: string
          hertelling_van?: string | null
          id?: string
          moment?: string
          per_plek?: NonNullable<Json>
          totaal?: number
          voorraad_artikel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voorraad_telling_hertelling_van_fkey"
            columns: ["hertelling_van"]
            isOneToOne: false
            referencedRelation: "voorraad_telling"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_telling_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "v_voorraad_stand"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_telling_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "voorraad_artikel"
            referencedColumns: ["id"]
          },
        ]
      }
      voorraad_telvraag: {
        Row: {
          created_at: string
          datum: string
          id: string
          prioriteit_reden: string | null
          status: string
          telling_id: string | null
          vestiging: string
          voorraad_artikel_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          datum: string
          id?: string
          prioriteit_reden?: string | null
          status?: string
          telling_id?: string | null
          vestiging: string
          voorraad_artikel_id: string
        }
        Update: {
          created_at?: string
          datum?: string
          id?: string
          prioriteit_reden?: string | null
          status?: string
          telling_id?: string | null
          vestiging?: string
          voorraad_artikel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voorraad_telvraag_telling_id_fkey"
            columns: ["telling_id"]
            isOneToOne: false
            referencedRelation: "voorraad_telling"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_telvraag_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "v_voorraad_stand"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_telvraag_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "voorraad_artikel"
            referencedColumns: ["id"]
          },
        ]
      }
      voorraad_verbruik_alternatief: {
        Row: {
          aanname: boolean
          alternatief_artikel_id: string
          created_at: string
          id: string
          lightspeed_product_id: string
          notitie: string | null
          verkopen_per_fles: number
          vestiging: string
          voorkeur_artikel_id: string
        }
        ComputedFields: never
        Insert: {
          aanname?: boolean
          alternatief_artikel_id: string
          created_at?: string
          id?: string
          lightspeed_product_id: string
          notitie?: string | null
          verkopen_per_fles: number
          vestiging: string
          voorkeur_artikel_id: string
        }
        Update: {
          aanname?: boolean
          alternatief_artikel_id?: string
          created_at?: string
          id?: string
          lightspeed_product_id?: string
          notitie?: string | null
          verkopen_per_fles?: number
          vestiging?: string
          voorkeur_artikel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voorraad_verbruik_alternatief_alternatief_artikel_id_fkey"
            columns: ["alternatief_artikel_id"]
            isOneToOne: false
            referencedRelation: "v_voorraad_stand"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_verbruik_alternatief_alternatief_artikel_id_fkey"
            columns: ["alternatief_artikel_id"]
            isOneToOne: false
            referencedRelation: "voorraad_artikel"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_verbruik_alternatief_voorkeur_artikel_id_fkey"
            columns: ["voorkeur_artikel_id"]
            isOneToOne: false
            referencedRelation: "v_voorraad_stand"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_verbruik_alternatief_voorkeur_artikel_id_fkey"
            columns: ["voorkeur_artikel_id"]
            isOneToOne: false
            referencedRelation: "voorraad_artikel"
            referencedColumns: ["id"]
          },
        ]
      }
      voorraad_verbruik_koppeling: {
        Row: {
          factor: number
          id: string
          lightspeed_product_id: string
          voorraad_artikel_id: string
        }
        ComputedFields: never
        Insert: {
          factor: number
          id?: string
          lightspeed_product_id: string
          voorraad_artikel_id: string
        }
        Update: {
          factor?: number
          id?: string
          lightspeed_product_id?: string
          voorraad_artikel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voorraad_verbruik_koppeling_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "v_voorraad_stand"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voorraad_verbruik_koppeling_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "voorraad_artikel"
            referencedColumns: ["id"]
          },
        ]
      }
      waste_pickups: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          acknowledged_reason: string | null
          created_at: string
          escalation_sent_at: string | null
          fraction: string
          id: string
          location: string
          pickup_date: string
          sluit_task_id: string | null
          source: string
          tussen_task_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          acknowledged_reason?: string | null
          created_at?: string
          escalation_sent_at?: string | null
          fraction: string
          id?: string
          location?: string
          pickup_date: string
          sluit_task_id?: string | null
          source: string
          tussen_task_id?: string | null
          updated_at?: string
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          acknowledged_reason?: string | null
          created_at?: string
          escalation_sent_at?: string | null
          fraction?: string
          id?: string
          location?: string
          pickup_date?: string
          sluit_task_id?: string | null
          source?: string
          tussen_task_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      weather_data: {
        Row: {
          condition: string
          date: string
          fetched_at: string
          id: string
          location: string
          precipitation: number | null
          temperature: number
          wind_speed: number | null
        }
        ComputedFields: never
        Insert: {
          condition: string
          date: string
          fetched_at?: string
          id?: string
          location: string
          precipitation?: number | null
          temperature: number
          wind_speed?: number | null
        }
        Update: {
          condition?: string
          date?: string
          fetched_at?: string
          id?: string
          location?: string
          precipitation?: number | null
          temperature?: number
          wind_speed?: number | null
        }
        Relationships: []
      }
      wisselkassa_aanvragen: {
        Row: {
          aangevraagd_door: string | null
          aangevraagd_door_naam: string | null
          created_at: string
          id: string
          mail_status: string
          toelichting: string | null
          vestiging: string
        }
        ComputedFields: never
        Insert: {
          aangevraagd_door?: string | null
          aangevraagd_door_naam?: string | null
          created_at?: string
          id?: string
          mail_status?: string
          toelichting?: string | null
          vestiging: string
        }
        Update: {
          aangevraagd_door?: string | null
          aangevraagd_door_naam?: string | null
          created_at?: string
          id?: string
          mail_status?: string
          toelichting?: string | null
          vestiging?: string
        }
        Relationships: []
      }
      zebra_testetiket: {
        Row: {
          aangevraagd_op: string
          bijgewerkt_op: string
          mac_ok: boolean | null
          model: string | null
          model_ok: boolean | null
          reden: string | null
          request_id: string
          status: string
          verloopt_op: string
        }
        ComputedFields: never
        Insert: {
          aangevraagd_op?: string
          bijgewerkt_op?: string
          mac_ok?: boolean | null
          model?: string | null
          model_ok?: boolean | null
          reden?: string | null
          request_id: string
          status?: string
          verloopt_op: string
        }
        Update: {
          aangevraagd_op?: string
          bijgewerkt_op?: string
          mac_ok?: boolean | null
          model?: string | null
          model_ok?: boolean | null
          reden?: string | null
          request_id?: string
          status?: string
          verloopt_op?: string
        }
        Relationships: []
      }
    }
    Views: {
      accommodation_occupancy: {
        Row: {
          available_spots: number | null
          capacity: number | null
          current_occupancy: number | null
          id: string | null
          location: string | null
          name: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      personeel_people_full: {
        Row: {
          assignments: Json | null
          competence: string | null
          created_at: string | null
          days_per_week: number | null
          deleted_at: string | null
          end_date: string | null
          housing_id: string | null
          housing_not_needed: boolean | null
          id: string | null
          location_id: string | null
          name: string | null
          notes: string | null
          pay: string | null
          room_id: string | null
          start_date: string | null
          team_id: string | null
          updated_at: string | null
          updated_by: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          assignments?: never
          competence?: string | null
          created_at?: string | null
          days_per_week?: number | null
          deleted_at?: string | null
          end_date?: string | null
          housing_id?: string | null
          housing_not_needed?: boolean | null
          id?: string | null
          location_id?: string | null
          name?: string | null
          notes?: string | null
          pay?: string | null
          room_id?: string | null
          start_date?: string | null
          team_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          user_id?: string | null
        }
        Update: {
          assignments?: never
          competence?: string | null
          created_at?: string | null
          days_per_week?: number | null
          deleted_at?: string | null
          end_date?: string | null
          housing_id?: string | null
          housing_not_needed?: boolean | null
          id?: string | null
          location_id?: string | null
          name?: string | null
          notes?: string | null
          pay?: string | null
          room_id?: string | null
          start_date?: string | null
          team_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "personeel_people_housing_id_fkey"
            columns: ["housing_id"]
            isOneToOne: false
            referencedRelation: "personeel_housing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personeel_people_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "personeel_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personeel_people_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "personeel_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personeel_people_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "personeel_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      v_advies_nauwkeurigheid: {
        Row: {
          artikel: string | null
          artikel_id: string | null
          gemiddelde_afwijking: number | null
          mape: number | null
          n: number | null
          niet_vergelijkbaar: number | null
          nulverbruik: number | null
          vestiging: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "advies_log_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "advies_log_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
        ]
      }
      v_bestel_advies_basis: {
        Row: {
          advies_tekst: string | null
          artikel: string | null
          artikel_id: string | null
          artikel_vorm_id: string | null
          datum: string | null
          eenheid: string | null
          geblokkeerd: boolean | null
          hoeveelheid: number | null
          hoeveelheid_basis: number | null
          id: string | null
          inhoud_basis: number | null
          inhoud_eenheid: string | null
          leverancier_id: string | null
          leverdag: string | null
          onzeker: boolean | null
          op_bord_regel_id: string | null
          verwacht_verbruik: number | null
          vestiging: string | null
          vorm: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "bestel_advies_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_advies_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_advies_artikel_vorm_id_fkey"
            columns: ["artikel_vorm_id"]
            isOneToOne: false
            referencedRelation: "artikel_vormen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_advies_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      v_bestel_historie_top: {
        Row: {
          artikel_id: string | null
          artikel_naam_ruw: string | null
          bonrol_flag: boolean | null
          hoe_vaak: number | null
          laatst_besteld: string | null
          laatste_aantal: number | null
          laatste_eenheid: string | null
          laatste_leverancier_id: string | null
          laatste_leverancier_naam: string | null
          laatste_verpakking: string | null
          vestiging: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "bestel_historie_import_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_historie_import_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
        ]
      }
      v_bord_regel_bestel: {
        Row: {
          aantal: number | null
          afwijking_tekst: string | null
          artikel_id: string | null
          artikel_vorm_id: string | null
          artikelnummer: string | null
          basis_eenheid: string | null
          bestelbaar: boolean | null
          created_at: string | null
          eenheid_controleren: boolean | null
          eenheid_ingevoerd: string | null
          id: string | null
          inhoud_per_verpakking: number | null
          leverancier_id: string | null
          leverancier_naam: string | null
          naam: string | null
          notitie: string | null
          reden_niet_bestelbaar: string | null
          restant_van: string | null
          status: string | null
          totaal_basis: number | null
          totaal_tekst: string | null
          variant_code: string | null
          vestiging: string | null
          vorm: string | null
          vorm_eenheid: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "bestel_signalen_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_signalen_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_signalen_artikel_vorm_id_fkey"
            columns: ["artikel_vorm_id"]
            isOneToOne: false
            referencedRelation: "artikel_vormen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_signalen_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_signalen_restant_van_fkey"
            columns: ["restant_van"]
            isOneToOne: false
            referencedRelation: "bestel_signalen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_signalen_restant_van_fkey"
            columns: ["restant_van"]
            isOneToOne: false
            referencedRelation: "v_bord_regel_bestel"
            referencedColumns: ["id"]
          },
        ]
      }
      v_cijfers_dag: {
        Row: {
          aantal_bonnen: number | null
          is_demo: boolean | null
          omzet_excl: number | null
          omzet_incl: number | null
          vestiging: string | null
          werkdag: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_cijfers_uur_weekdag: {
        Row: {
          gem_omzet: number | null
          isodow: number | null
          n_dagen: number | null
          uur: number | null
          vestiging: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_gerecht_allergenen: {
        Row: {
          berekend_op: string | null
          categorie: string | null
          gecontroleerd: boolean | null
          gerecht_id: string | null
          horeko_bevat: Database["public"]["Enums"]["allergen"][] | null
          horeko_bevat_mogelijk:
            | Database["public"]["Enums"]["allergen"][]
            | null
          horeko_bevat_niet: Database["public"]["Enums"]["allergen"][] | null
          horeko_declaratie_genegeerd: boolean | null
          horeko_export_datum: string | null
          horeko_gedeeltelijke_export: boolean | null
          horeko_letop_onvolledig: boolean | null
          horeko_match: string | null
          horeko_onbekend: Database["public"]["Enums"]["allergen"][] | null
          horeko_recept_key: string | null
          kaart_bevat: Database["public"]["Enums"]["allergen"][] | null
          kaart_codes: string[] | null
          kaart_glutenvrij: boolean | null
          kaart_momenten: string[] | null
          kaart_rubriek: string | null
          kaart_sporen: Database["public"]["Enums"]["allergen"][] | null
          kaart_vegan: boolean | null
          kaart_vestigingen: string[] | null
          labels: string[] | null
          naam: string | null
          op_kaart: boolean | null
          recept_allergenen: Database["public"]["Enums"]["allergen"][] | null
          recept_ingredienten_onbekend: number | null
          recept_sporen: Database["public"]["Enums"]["allergen"][] | null
          recept_status: string | null
          vestiging: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "gerechten_horeko_recept_key_fkey"
            columns: ["horeko_recept_key"]
            isOneToOne: false
            referencedRelation: "horeko_recepten"
            referencedColumns: ["horeko_key"]
          },
        ]
      }
      v_gerecht_kostprijs: {
        Row: {
          dekking_pct: number | null
          gerecht_id: string | null
          gerecht_naam: string | null
          kosten_horeko_portie: number | null
          kostprijs_bekend: number | null
          nieuwste_prijsdatum: string | null
          oudste_prijsdatum: string | null
          prijsbronnen: string | null
          recept_gecontroleerd: boolean | null
          recept_key: string | null
          regels: number | null
          regels_met_prijs: number | null
          regels_volledig: number | null
          verkoopprijs: number | null
          volledig: boolean | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_gerecht_verbruik_portie: {
        Row: {
          artikel_bron: string | null
          artikel_id: string | null
          artikel_naam: string | null
          basis_eenheid: string | null
          component_type: string | null
          diepte: number | null
          eenheid: string | null
          gerecht_id: string | null
          gerecht_naam: string | null
          hoeveelheid_basis: number | null
          hoeveelheid_portie: number | null
          pad: string | null
          probleem: string | null
          recept_gecontroleerd: boolean | null
          recept_key: string | null
          regel: string | null
          regel_id: number | null
          regel_volledig: boolean | null
          volledig: boolean | null
          wortel_key: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_horeko_artikel_allergenen_effectief: {
        Row: {
          allergenen: Database["public"]["Enums"]["allergen"][] | null
          artikel_id: string | null
          bron: string | null
          horeko_id: number | null
          naam: string | null
          sporen: Database["public"]["Enums"]["allergen"][] | null
          status: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "horeko_artikelen_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "horeko_artikelen_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
        ]
      }
      v_ingredienten_stats: {
        Row: {
          aantal_recepten: number | null
          id: string | null
          laatst_gebruikt: string | null
          naam: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_kassa_dekking_gerecht: {
        Row: {
          aandeel_pct: number | null
          bronnen: string | null
          gerechten: string | null
          kassanaam_laatst: string | null
          lightspeed_product_id: string | null
          omzet_excl: number | null
          periode_tot: string | null
          periode_van: string | null
          rang: number | null
          status: string | null
          stuks: number | null
          stuks_gekoppeld_op_datum: number | null
          stuks_zeker_op_datum: number | null
          suggestie_gerecht: string | null
          suggestie_gerecht_id: string | null
          vestiging: string | null
          vestiging_afgedekt_pct: number | null
          vestiging_gerecht_zeker_pct: number | null
          vestiging_knoppen_los: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "horeko_recepten_gerecht_id_fkey"
            columns: ["suggestie_gerecht_id"]
            isOneToOne: false
            referencedRelation: "gerechten"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "horeko_recepten_gerecht_id_fkey"
            columns: ["suggestie_gerecht_id"]
            isOneToOne: false
            referencedRelation: "v_gerecht_allergenen"
            referencedColumns: ["gerecht_id"]
          },
        ]
      }
      v_leer_voorstellen_open: {
        Row: {
          artikel_id: string | null
          beoordeeld_door: string | null
          beoordeeld_op: string | null
          bijgewerkt_op: string | null
          created_at: string | null
          huidige_waarde: number | null
          id: string | null
          onderbouwing: Json | null
          onderwerp: string | null
          soort: string | null
          status: string | null
          vestiging: string | null
          voorgestelde_waarde: number | null
          voorraad_artikel_id: string | null
        }
        ComputedFields: never
        Insert: {
          artikel_id?: string | null
          beoordeeld_door?: string | null
          beoordeeld_op?: string | null
          bijgewerkt_op?: string | null
          created_at?: string | null
          huidige_waarde?: number | null
          id?: string | null
          onderbouwing?: Json | null
          onderwerp?: string | null
          soort?: string | null
          status?: string | null
          vestiging?: string | null
          voorgestelde_waarde?: number | null
          voorraad_artikel_id?: string | null
        }
        Update: {
          artikel_id?: string | null
          beoordeeld_door?: string | null
          beoordeeld_op?: string | null
          bijgewerkt_op?: string | null
          created_at?: string | null
          huidige_waarde?: number | null
          id?: string | null
          onderbouwing?: Json | null
          onderwerp?: string | null
          soort?: string | null
          status?: string | null
          vestiging?: string | null
          voorgestelde_waarde?: number | null
          voorraad_artikel_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leer_voorstel_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leer_voorstel_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leer_voorstel_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "v_voorraad_stand"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leer_voorstel_voorraad_artikel_id_fkey"
            columns: ["voorraad_artikel_id"]
            isOneToOne: false
            referencedRelation: "voorraad_artikel"
            referencedColumns: ["id"]
          },
        ]
      }
      v_leverancier_opties: {
        Row: {
          artikel_id: string | null
          artikel_naam: string | null
          basis_eenheid: string | null
          bron: string | null
          bron_datum: string | null
          categorie: string | null
          geverifieerd: boolean | null
          leverancier: string | null
          leverancier_id: string | null
          levert: boolean | null
          prijs_excl: number | null
          prijs_per_basis: number | null
          vast: boolean | null
          verpakking: string | null
          vestiging: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_lightspeed_status: {
        Row: {
          laatste_fout: string | null
          laatste_sync_op: string | null
          merchant_id: string | null
          status: string | null
          token_expires_at: string | null
          token_geldig: boolean | null
          updated_at: string | null
          vestiging: string | null
        }
        ComputedFields: never
        Insert: {
          laatste_fout?: string | null
          laatste_sync_op?: string | null
          merchant_id?: string | null
          status?: string | null
          token_expires_at?: string | null
          token_geldig?: never
          updated_at?: string | null
          vestiging?: string | null
        }
        Update: {
          laatste_fout?: string | null
          laatste_sync_op?: string | null
          merchant_id?: string | null
          status?: string | null
          token_expires_at?: string | null
          token_geldig?: never
          updated_at?: string | null
          vestiging?: string | null
        }
        Relationships: []
      }
      v_prijs_aankoop: {
        Row: {
          aantal: number | null
          artikel_id: string | null
          basis_eenheid: string | null
          bron: string | null
          btw_omgerekend: boolean | null
          datum: string | null
          eenheid: string | null
          id: string | null
          inhoud: number | null
          leverancier: string | null
          leverancier_id: string | null
          naam: string | null
          prijs_excl: number | null
          prijs_per_basis: number | null
          verpakking: string | null
          vestiging: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "bestel_historie_import_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "artikelen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_historie_import_artikel_id_fkey"
            columns: ["artikel_id"]
            isOneToOne: false
            referencedRelation: "v_ingredienten_stats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bestel_historie_import_leverancier_id_fkey"
            columns: ["leverancier_id"]
            isOneToOne: false
            referencedRelation: "leveranciers"
            referencedColumns: ["id"]
          },
        ]
      }
      v_prijs_signaal: {
        Row: {
          artikel_id: string | null
          eenheid: string | null
          laatste_datum: string | null
          leverancier: string | null
          leverancier_id: string | null
          n_vergelijk: number | null
          naam: string | null
          normale_prijs: number | null
          nu_bron: string | null
          nu_prijs: number | null
          pijl: boolean | null
          richting: string | null
          tooltip: string | null
          verpakking: string | null
          verschil_eur: number | null
          verschil_pct: number | null
          vestiging: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_prijsverschil_leverancier: {
        Row: {
          artikel_id: string | null
          artikel_naam: string | null
          basis_eenheid: string | null
          categorie: string | null
          geverifieerd: boolean | null
          goedkoopste_leverancier: string | null
          goedkoopste_prijs_per_basis: number | null
          huidige_leverancier: string | null
          huidige_prijs_per_basis: number | null
          jaar_uitgave: number | null
          jaarvolume_basis: number | null
          jaarvolume_besteleenheden: number | null
          kooyman_duurder: boolean | null
          mogelijke_besparing_jaar: number | null
          n_aankopen: number | null
          periode_dagen: number | null
          structureel: boolean | null
          verschil_pct: number | null
          vestiging: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_recept_allergenen: {
        Row: {
          allergenen: Database["public"]["Enums"]["allergen"][] | null
          allergenen_notitie: string | null
          onbekende_ingredienten: number | null
          recept_id: string | null
          sporen: Database["public"]["Enums"]["allergen"][] | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_vestiging_open_14d: {
        Row: {
          bron: string | null
          datum: string | null
          google_open: boolean | null
          google_tijden: string | null
          open_advies: boolean | null
          open_app: boolean | null
          opgehaald_op: string | null
          verschil_met_app: boolean | null
          vestiging: string | null
          weekdag: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_voorraad_bewegingen: {
        Row: {
          bron_ref: string | null
          bronkwaliteit: string | null
          datum: string | null
          hoeveelheid: number | null
          soort: string | null
          vestiging: string | null
          voorraad_artikel_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_voorraad_stand: {
        Row: {
          actief: boolean | null
          bestelbuffer: number | null
          correcties: number | null
          created_at: string | null
          dagen_sinds_telling: number | null
          effectieve_opslag_pct: number | null
          geteld: number | null
          id: string | null
          kassa: number | null
          laatst_geteld_op: string | null
          laatste_telling: string | null
          laatste_telling_id: string | null
          naam: string | null
          notitie: string | null
          ontvangen: number | null
          opslag: number | null
          opslag_groep: string | null
          opslagplekken: Json | null
          stand: number | null
          status: string | null
          tel_eenheid: string | null
          tellen_nodig: boolean | null
          telmoment: string | null
          telrol: string | null
          telvraag_vandaag: boolean | null
          verbruiksopslag_pct: number | null
          vestiging: string | null
          volledig: boolean | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "voorraad_artikel_opslag_groep_fkey"
            columns: ["opslag_groep"]
            isOneToOne: false
            referencedRelation: "verbruik_opslag_groep"
            referencedColumns: ["groep"]
          },
        ]
      }
      v_voorraad_telachterstand: {
        Row: {
          drie_dagen_niet_geteld: boolean | null
          laatste_telling_op: string | null
          opeenvolgende_dagen_niet_geteld: number | null
          open_telvragen_vandaag: number | null
          vestiging: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      _bord_vorm_kiezen: { Args: { p_bordregel: string }; Returns: Json }
      _bord_vorm_toepassen: {
        Args: { p_bordregel: string; p_door: string; p_toepassen: boolean }
        Returns: Json
      }
      _bord_vorm_vastleggen: {
        Args: {
          p_artikel_id: string
          p_artikelnummer: string
          p_eenheid: string
          p_inhoud_basis: number
          p_inhoud_eenheid: string
          p_leverancier_id: string
          p_naam: string
          p_prijs: number
          p_prijs_bron: string
          p_prijs_datum: string
          p_vestiging: string
          p_vorm: string
        }
        Returns: Json
      }
      artikel_zoek_v2: {
        Args: { p_limit?: number; p_tekst: string; p_vestiging: string }
        Returns: {
          artikel_id: string
          bron: string
          naam: string
          op_vestiging: boolean
          score: number
          standaard_eenheid: string
          standaard_vorm: string
          status: string
        }[]
      }
      bestel_backorder_melden: {
        Args: {
          p_bron_vestiging?: string
          p_leverancier_id: string
          p_regels: Json
          p_vestiging: string
          p_volledig?: boolean
        }
        Returns: Json
      }
      bestel_besteldag_regel: {
        Args: {
          _besteldag: string
          _leverancier_id: string
          _vestiging: string
        }
        Returns: {
          actief: boolean
          created_at: string
          deadline_tijd: string | null
          deleted_at: string | null
          geldig_tot: string | null
          geldig_vanaf: string | null
          id: string
          leverancier_id: string
          leverdag_offset: number
          updated_at: string
          vestiging: string | null
          weekdag: number
        }[]
        SetofOptions: {
          from: "*"
          to: "leverancier_besteldagen"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      bestel_deadline_hints: {
        Args: { _nu?: string; _vestiging: string }
        Returns: {
          besteldag: string
          deadline_tijd: string
          leverancier_id: string
          volgende_besteldag: string
        }[]
      }
      bestel_eerste_open_dag: {
        Args: { _datum: string; _vestiging: string }
        Returns: string
      }
      bestel_leverdatum_leverancier: {
        Args: {
          _leverancier_id: string
          _tijd?: string
          _vanaf: string
          _vestiging: string
        }
        Returns: string
      }
      bestel_verwachte_levering: {
        Args: {
          _besteld_op: string
          _leverancier_id: string
          _vestiging: string
        }
        Returns: string
      }
      bestelbot_aanroep_afsluiten: {
        Args: {
          p_audit_id: string
          p_ids?: string[]
          p_resultaat: Json
          p_succes: boolean
        }
        Returns: undefined
      }
      bestelbot_aanroep_start: {
        Args: { p_actie: string; p_ip: string; p_vestiging: string }
        Returns: {
          audit_id: string
          http_status: number
          toegestaan: boolean
        }[]
      }
      bestelbot_advies_loggen: {
        Args: {
          p_datum: string
          p_leverdag: string
          p_methode_versie?: string
          p_regels: Json
          p_vestiging: string
        }
        Returns: Json
      }
      bestelbot_advies_vervangen: {
        Args: {
          p_datum: string
          p_leverdag: string
          p_regels: Json
          p_vestiging: string
        }
        Returns: Json
      }
      bestelbot_deactiveer: {
        Args: { p_ids: string[]; p_reden: string; p_vestiging: string }
        Returns: Json
      }
      bestelbot_import_historie: {
        Args: { p_audit_id: string; p_rijen: Json; p_vestiging: string }
        Returns: Json
      }
      bestelbot_koppel:
        | {
            Args: {
              p_artikel_id: string
              p_id: string
              p_leverancier_id: string
              p_match: number
              p_vestiging: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_artikel_id: string
              p_artikel_vorm_id: string
              p_id: string
              p_leverancier_id: string
              p_match: number
              p_vestiging: string
            }
            Returns: Json
          }
      bestelbot_lees_besteld: {
        Args: { p_vestiging: string }
        Returns: {
          aantal: number
          artikel_id: string
          besteld_op: string
          bestelreferentie: string
          dagen_te_laat: number
          eenheid: string
          id: string
          leverancier_id: string
          leverancier_naam: string
          naam: string
          te_laat: boolean
          verwachte_levering: string
        }[]
      }
      bestelbot_lees_open: {
        Args: { p_vestiging: string }
        Returns: {
          aantal: number
          artikel_id: string
          created_at: string
          eenheid: string
          id: string
          leverancier_id: string
          leverancier_naam: string
          levering_opmerking: string
          match_zekerheid: number
          naam: string
          notitie: string
          restant_van: string
        }[]
      }
      bestelbot_lees_open_v2: {
        Args: { p_vestiging: string }
        Returns: {
          aantal: number | null
          afwijking_tekst: string | null
          artikel_id: string | null
          artikel_vorm_id: string | null
          artikelnummer: string | null
          basis_eenheid: string | null
          bestelbaar: boolean | null
          created_at: string | null
          eenheid_controleren: boolean | null
          eenheid_ingevoerd: string | null
          id: string | null
          inhoud_per_verpakking: number | null
          leverancier_id: string | null
          leverancier_naam: string | null
          naam: string | null
          notitie: string | null
          reden_niet_bestelbaar: string | null
          restant_van: string | null
          status: string | null
          totaal_basis: number | null
          totaal_tekst: string | null
          variant_code: string | null
          vestiging: string | null
          vorm: string | null
          vorm_eenheid: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "v_bord_regel_bestel"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      bestelbot_leverancier_actief: {
        Args: { p_leverancier_id: string; p_vestiging: string }
        Returns: boolean
      }
      bestelbot_markeer_besteld: {
        Args: { p_regels: Json; p_vestiging: string }
        Returns: Json
      }
      bestelbot_markeer_besteld_v2: {
        Args: { p_regels: Json; p_vestiging: string }
        Returns: Json
      }
      bestelbot_normaliseer: { Args: { p_tekst: string }; Returns: string }
      bestelbot_prijzen_opslaan: { Args: { p_rijen: Json }; Returns: Json }
      bestelbot_vorm_vastleggen: {
        Args: { p_rij: Json; p_vestiging: string }
        Returns: Json
      }
      besteleenheid_norm: { Args: { p: string }; Returns: string }
      bord_afwijking: {
        Args: {
          p_artikel_id: string
          p_basis_eenheid: string
          p_excl?: string
          p_totaal_basis: number
          p_vestiging: string
        }
        Returns: string
      }
      bord_artikel_aanmaken: {
        Args: {
          p_artikelnummer?: string
          p_eenheid: string
          p_inhoud_basis?: number
          p_inhoud_eenheid?: string
          p_leverancier_id: string
          p_naam: string
          p_prijs?: number
          p_vestiging: string
          p_vorm?: string
        }
        Returns: Json
      }
      bord_regel_koppelen: {
        Args: {
          p_artikel_id: string
          p_artikel_vorm_id: string
          p_signaal_id: string
        }
        Returns: Json
      }
      bord_vorm_automatisch: {
        Args: { p_bordregel: string; p_toepassen?: boolean }
        Returns: Json
      }
      bord_vorm_automatisch_batch: {
        Args: { p_toepassen?: boolean; p_vestiging: string }
        Returns: Json
      }
      claim_next_print_job: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          label_omschrijving: string
          zpl: string
        }[]
      }
      current_user_location: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      drank_advies: {
        Args: { p_vestiging: string }
        Returns: {
          aanname: boolean
          advies_per_week: number
          artikel: string
          bestel_eenheid: string
          bestellen: boolean
          eenheid: string
          groep: string
          ontvangen_sinds: number
          per_week: number
          stand: number
          telling_aantal: number
          telling_datum: string
          toelichting: string
          verbruik_sinds: number
        }[]
      }
      drank_advies_kern: {
        Args: { p_vestiging: string }
        Returns: {
          aanname: boolean
          advies_per_week: number
          artikel: string
          bestel_eenheid: string
          bestellen: boolean
          eenheid: string
          groep: string
          ontvangen_sinds: number
          per_week: number
          stand: number
          telling_aantal: number
          telling_datum: string
          toelichting: string
          verbruik_sinds: number
        }[]
      }
      eenheid_tekst: {
        Args: { p_eenheid: string; p_waarde: number }
        Returns: string
      }
      euro_nl: { Args: { p: number }; Returns: string }
      f_omzet_effectief: {
        Args: { eitje_omzet: number; ls_omzet: number }
        Returns: {
          bron: string
          omzet: number
        }[]
      }
      f_uren_bezetting_per_uur: {
        Args: {
          p_bron?: string
          p_tot: string
          p_van: string
          p_vestigingen: string[]
        }
        Returns: {
          fte_fractie: number
          headcount: number
          uur: number
          vestiging: string
          werkdag: string
        }[]
      }
      f_vorige_periode: {
        Args: { p_mode?: string; p_tot: string; p_van: string }
        Returns: {
          prev_tot: string
          prev_van: string
        }[]
      }
      fase2_mag_vestiging: {
        Args: { _uid: string; _vestiging: string }
        Returns: boolean
      }
      fase2_schakelaars: {
        Args: Record<PropertyKey, never>
        Returns: {
          aan: boolean
          mag_beslissen: boolean
          vestiging: string
          vlag: string
        }[]
      }
      fase2_vlag_aan: {
        Args: { _vestiging: string; _vlag: string }
        Returns: boolean
      }
      foh_rename_category: {
        Args: {
          _department: string
          _location: string
          _new: string
          _old: string
          _phase: string
        }
        Returns: undefined
      }
      foh_tasks_archiveer_oud: { Args: { _dagen?: number }; Returns: number }
      foodbar_keuken_vertaling_claim: {
        Args: { _sleutel: string; _user: string }
        Returns: string
      }
      foodbar_keuken_vertaling_claim_v3: {
        Args: { _sleutel: string; _tekens: number; _user: string }
        Returns: string
      }
      generate_order_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      gerecht_kostprijs_lezen: {
        Args: Record<PropertyKey, never>
        Returns: {
          dekking_pct: number | null
          gerecht_id: string | null
          gerecht_naam: string | null
          kosten_horeko_portie: number | null
          kostprijs_bekend: number | null
          nieuwste_prijsdatum: string | null
          oudste_prijsdatum: string | null
          prijsbronnen: string | null
          recept_gecontroleerd: boolean | null
          recept_key: string | null
          regels: number | null
          regels_met_prijs: number | null
          regels_volledig: number | null
          verkoopprijs: number | null
          volledig: boolean | null
        }[]
        SetofOptions: {
          from: "*"
          to: "v_gerecht_kostprijs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_user_location: { Args: { _user_id: string }; Returns: string }
      get_user_role: {
        Args: { uid: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      get_waste_tasks_token: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      heeft_vestiging: {
        Args: { _loc: string; _user_id: string }
        Returns: boolean
      }
      herbereken_horeko_allergenen: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      importeer_midsland_keukenlijsten: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      ingredienten_merge: {
        Args: { _drop: string[]; _keep: string }
        Returns: number
      }
      interne_bestelling_annuleren: {
        Args: { p_bestelling_id: string }
        Returns: Json
      }
      interne_bestelling_geleverd: {
        Args: { p_aantal?: number; p_bestelling_id: string }
        Returns: Json
      }
      interne_bestelling_ontvangen: {
        Args: {
          p_aantal?: number
          p_bestelling_id: string
          p_opmerking?: string
        }
        Returns: Json
      }
      interne_bestelling_plaatsen: {
        Args: {
          p_aantal: number
          p_aanvraag_sleutel?: string
          p_bestel_signaal_id?: string
          p_notitie?: string
          p_product_id: string
        }
        Returns: Json
      }
      interne_bestellingen_lezen: {
        Args: { p_dagen?: number; p_vestiging: string }
        Returns: {
          aantal: number
          besteld_op: string
          bestelling_id: string
          eenheid: string
          geleverd_aantal: number
          geleverd_op: string
          kan_annuleren: boolean
          kan_ontvangen: boolean
          mep_datum: string
          naam: string
          notitie: string
          ontvangen_aantal: number
          ontvangen_op: string
          product_id: string
          status: string
          taak_status: string
          van_vestiging: string
        }[]
      }
      interne_levering_check: {
        Args: { p_mijn: string; p_naar: string; p_van: string }
        Returns: undefined
      }
      interne_levering_mep_datum: {
        Args: { p_nu?: string; p_van: string }
        Returns: string
      }
      interne_mep_lijst: {
        Args: { p_vestiging: string }
        Returns: {
          aantal: number
          besteld_op: string
          bestelling_id: string
          eenheid: string
          geleverd_aantal: number
          geleverd_op: string
          inhoud_eenheid: string
          inhoud_per_eenheid: number
          mep_datum: string
          mep_taak_id: string
          naam: string
          naar_vestiging: string
          notitie: string
          product_id: string
          status: string
          taak_status: string
          te_laat: boolean
        }[]
      }
      interne_product_opslaan: {
        Args: {
          p_actief?: boolean
          p_artikel_id?: string
          p_eenheid?: string
          p_id: string
          p_inhoud_eenheid?: string
          p_inhoud_per_eenheid?: number
          p_max_per_bestelling?: number
          p_naam: string
          p_naar: string
          p_notitie?: string
          p_recept_id?: string
          p_van: string
          p_volgorde?: number
        }
        Returns: string
      }
      interne_producten_lijst: {
        Args: { p_vestiging: string }
        Returns: {
          eenheid: string
          inhoud_eenheid: string
          inhoud_per_eenheid: number
          max_per_bestelling: number
          naam: string
          open_aantal: number
          product_id: string
          van_vestiging: string
          volgende_mep_datum: string
          volgorde: number
        }[]
      }
      interne_v2_annuleren: {
        Args: { p_aantal: number; p_aanvraag_id: string; p_vestiging: string }
        Returns: Json
      }
      interne_v2_artikelen_zoeken: {
        Args: { p_vestiging: string; p_zoek: string }
        Returns: Json
      }
      interne_v2_eis_rol: { Args: { p_beheer: boolean }; Returns: undefined }
      interne_v2_eis_vestiging: {
        Args: { p_vestiging: string }
        Returns: undefined
      }
      interne_v2_eis_vestiging_iedereen: {
        Args: { p_vestiging: string }
        Returns: undefined
      }
      interne_v2_inplannen: {
        Args: {
          p_aantal: number
          p_aanvraag_id: string
          p_mep_datum: string
          p_verwachte_leverdag: string
          p_vestiging: string
        }
        Returns: Json
      }
      interne_v2_json: { Args: { p_id: string }; Returns: Json }
      interne_v2_klaarzetten: {
        Args: {
          p_aantal: number
          p_aanvraag_id: string
          p_meegeven: boolean
          p_verwachte_leverdag: string
          p_vestiging: string
        }
        Returns: Json
      }
      interne_v2_koppelen: {
        Args: {
          p_aanvraag_id: string
          p_product_id: string
          p_vestiging: string
        }
        Returns: Json
      }
      interne_v2_lezen: {
        Args: { p_kant: string; p_vestiging: string }
        Returns: Json
      }
      interne_v2_meegegeven: {
        Args: { p_aantal: number; p_aanvraag_id: string; p_vestiging: string }
        Returns: Json
      }
      interne_v2_mep_klaar: {
        Args: { p_aantal: number; p_taak_id: string; p_vestiging: string }
        Returns: Json
      }
      interne_v2_ontvangen: {
        Args: {
          p_aantal: number
          p_aanvraag_id: string
          p_opmerking: string
          p_vestiging: string
        }
        Returns: Json
      }
      interne_v2_pak: {
        Args: { p_id: string; p_vestiging: string }
        Returns: {
          aanvraag_sleutel: string | null
          artikel_id: string | null
          besteld_aantal: number
          besteld_door: string | null
          besteld_op: string
          bevestigd_door: string | null
          bevestigd_op: string | null
          created_at: string
          eenheid: string
          geannuleerd_aantal: number
          geannuleerd_door: string | null
          geannuleerd_op: string | null
          gewenste_leverdag: string | null
          id: string
          klaar_aantal: number
          klaar_door: string | null
          klaar_op: string | null
          meegegeven_aantal: number
          meegegeven_door: string | null
          meegegeven_op: string | null
          mep_aantal: number
          mep_datum: string | null
          mep_klaar_aantal: number
          mep_taak_id: string | null
          naar_vestiging: string
          notitie: string | null
          ontvangen_aantal: number
          ontvangen_door: string | null
          ontvangen_op: string | null
          ontvangst_opmerking: string | null
          ontvangst_regel_id: string | null
          product_id: string | null
          proef: boolean
          status: string
          updated_at: string
          van_vestiging: string
          verwachte_leverdag: string | null
          voorraad_aantal: number
          vrije_naam: string | null
        }
        SetofOptions: {
          from: "*"
          to: "interne_aanvraag"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      interne_v2_pak_iedereen: {
        Args: { p_id: string; p_vestiging: string }
        Returns: {
          aanvraag_sleutel: string | null
          artikel_id: string | null
          besteld_aantal: number
          besteld_door: string | null
          besteld_op: string
          bevestigd_door: string | null
          bevestigd_op: string | null
          created_at: string
          eenheid: string
          geannuleerd_aantal: number
          geannuleerd_door: string | null
          geannuleerd_op: string | null
          gewenste_leverdag: string | null
          id: string
          klaar_aantal: number
          klaar_door: string | null
          klaar_op: string | null
          meegegeven_aantal: number
          meegegeven_door: string | null
          meegegeven_op: string | null
          mep_aantal: number
          mep_datum: string | null
          mep_klaar_aantal: number
          mep_taak_id: string | null
          naar_vestiging: string
          notitie: string | null
          ontvangen_aantal: number
          ontvangen_door: string | null
          ontvangen_op: string | null
          ontvangst_opmerking: string | null
          ontvangst_regel_id: string | null
          product_id: string | null
          proef: boolean
          status: string
          updated_at: string
          van_vestiging: string
          verwachte_leverdag: string | null
          voorraad_aantal: number
          vrije_naam: string | null
        }
        SetofOptions: {
          from: "*"
          to: "interne_aanvraag"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      interne_v2_plaatsen: {
        Args: {
          p_aantal: number
          p_aanvraag_sleutel: string
          p_eenheid: string
          p_gewenste_leverdag: string
          p_notitie: string
          p_product_id: string
          p_vestiging: string
          p_vrije_naam: string
        }
        Returns: Json
      }
      interne_v2_product_opslaan: {
        Args: {
          p_artikel_id: string
          p_beschikbaar: boolean
          p_eenheid: string
          p_inhoud_eenheid: string
          p_inhoud_per_eenheid: number
          p_max: number
          p_vestiging: string
        }
        Returns: Json
      }
      interne_v2_producten_beheer: {
        Args: { p_vestiging: string }
        Returns: Json
      }
      interne_v2_producten_lijst: {
        Args: { p_vestiging: string }
        Returns: Json
      }
      interne_v2_status_van: {
        Args: {
          p_besteld: number
          p_bevestigd: boolean
          p_geannuleerd: number
          p_gekoppeld: boolean
          p_klaar: number
          p_mee: number
          p_ontvangen: number
        }
        Returns: string
      }
      interne_v2_zet_status: { Args: { p_id: string }; Returns: string }
      interne_vorm_opslaan: {
        Args: {
          p_eenheid: string
          p_inhoud: number
          p_inhoud_eenheid: string
          p_product_id: string
        }
        Returns: Json
      }
      is_actief_teamlid: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_inkoop_beheerder: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_manager_same_location: {
        Args: { _profile_user_id: string }
        Returns: boolean
      }
      is_mt_lid: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_service_call: { Args: Record<PropertyKey, never>; Returns: boolean }
      keuken_advies: {
        Args: { p_nu?: string; p_vestiging: string }
        Returns: {
          advies_vormen: number
          basis_eenheid: string
          behoefte: number
          deze_levering: string
          inhoud_vorm: number
          leverancier_naam: string
          naam: string
          onderweg_op_tijd: number
          onderweg_restant: number
          opslag: number
          reden: string
          stand: number
          status: string
          telartikel_id: string
          verwacht_verbruik: number
          volgende_levering: string
          vorm: string
        }[]
      }
      keuken_artikel_verbruik: {
        Args: {
          p_artikel_id: string
          p_tot: string
          p_van: string
          p_vestiging: string
        }
        Returns: {
          datum: string
          gerechten: number
          verbruik: number
          volledig: boolean
        }[]
      }
      keuken_basis_vorig_jaar: {
        Args: { p_tot: string; p_van: string; p_vestiging: string }
        Returns: {
          basis: number
          datum: string
          gerecht_id: string
          ref_open: number
          referentiedagen: string
        }[]
      }
      keuken_controle_afwijking: {
        Args: { p_datum: string; p_telartikel_id: string }
        Returns: {
          afwijking: number
          afwijking_pct: number
          controle: boolean
          geteld_basis: number
          ontvangen: number
          volledig: boolean
          voorspeld: number
          vorige_basis: number
          vorige_datum: string
          werkelijk: number
        }[]
      }
      keuken_gerecht_verkoop_dag: {
        Args: { p_tot: string; p_van: string; p_vestiging: string }
        Returns: {
          datum: string
          gerecht_id: string
          stuks: number
        }[]
      }
      keuken_referentiedag: {
        Args: { p_datum: string; p_vestiging: string }
        Returns: string
      }
      keuken_telling_opslaan: {
        Args: {
          p_aantal: number
          p_datum?: string
          p_moment?: string
          p_telartikel_id: string
        }
        Returns: string
      }
      keuken_telpool_dag: {
        Args: { p_datum?: string; p_vestiging: string }
        Returns: {
          basis_eenheid: string
          controle: boolean
          geteld_vandaag: boolean
          in_telpool: boolean
          klaar: boolean
          laatste_telling: string
          leverancier_naam: string
          morgen_besteldag: boolean
          naam: string
          reden: string
          tel_label: string
          telartikel_id: string
          volgorde: number
        }[]
      }
      keuken_telpool_dag_kern: {
        Args: { p_datum?: string; p_vestiging: string }
        Returns: {
          basis_eenheid: string
          controle: boolean
          geteld_vandaag: boolean
          in_telpool: boolean
          klaar: boolean
          laatste_telling: string
          leverancier_naam: string
          morgen_besteldag: boolean
          naam: string
          reden: string
          tel_label: string
          telartikel_id: string
          volgorde: number
        }[]
      }
      keuken_verwachte_verkoop: {
        Args: { p_tot: string; p_van: string; p_vestiging: string }
        Returns: {
          basis_vorig_jaar: number
          datum: string
          gerecht_id: string
          gerecht_naam: string
          is_open: boolean
          kalender_factor: number
          opmerking: string
          referentiedagen: string
          trend: number
          verwacht: number
          vestiging: string
        }[]
      }
      keuken_voorraad_stand: {
        Args: { p_tot?: string; p_vestiging: string }
        Returns: {
          artikel_id: string
          basis_eenheid: string
          geteld: number
          laatste_telling: string
          naam: string
          ontvangen: number
          opslag: number
          reden: string
          stand: number
          telartikel_id: string
          verbruik: number
          volledig: boolean
        }[]
      }
      keuken_vorige_open_dag: {
        Args: { p_dag: string; p_vestiging: string }
        Returns: string
      }
      leercurve_bijwerken: { Args: Record<PropertyKey, never>; Returns: Json }
      mag_cijfers_zien: { Args: { _uid: string }; Returns: boolean }
      mag_loonkosten_zien: { Args: { _uid: string }; Returns: boolean }
      mep_bouw_dag: {
        Args: { _datum: string; _vestiging: string }
        Returns: number
      }
      mep_genereer_batchnummer: {
        Args: { _vestiging: string }
        Returns: string
      }
      mep_is_open: {
        Args: { _datum: string; _vestiging: string }
        Returns: boolean
      }
      mep_taak_afronden: {
        Args: {
          _aantal_gemaakt?: number
          _notitie?: string
          _taak_id: string
          _temperatuur?: number
        }
        Returns: Json
      }
      mep_taak_heropenen: { Args: { _taak_id: string }; Returns: undefined }
      mep_verplaats_dag: {
        Args: { _naar: string; _van: string; _vestiging: string }
        Returns: number
      }
      mep_volgende_open_dag: {
        Args: { _vanaf: string; _vestiging: string }
        Returns: string
      }
      mep_vorige_open_dag: {
        Args: { _vestiging: string; _voor: string }
        Returns: string
      }
      midsland_claim_print_job: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          zpl: string
        }[]
      }
      midsland_finish_print_job: {
        Args: { _id: string; _ongeldig?: boolean; _sent: boolean }
        Returns: boolean
      }
      midsland_print_heartbeat: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      ontvangst_afwijkingen: {
        Args: { p_alleen_open?: boolean; p_van?: string; p_vestiging: string }
        Returns: {
          aantal: number
          afgehandeld: boolean
          ander_product: string
          besteld_aantal: number
          credit_status: string
          factuur_aantal: number
          factuur_check: string
          factuur_refs: string
          leverancier_naam: string
          naam: string
          ontvangen_op: string
          ontvangst_regel_id: string
          opmerking: string
          ordernummer: string
          uitkomst: string
        }[]
      }
      ontvangst_controle_standaard: {
        Args: { p_dag: string; p_leverancier_id: string; p_vestiging: string }
        Returns: string
      }
      ontvangst_factuur_koppelen: {
        Args: { p_tot: string; p_van: string; p_vestiging: string }
        Returns: Json
      }
      ontvangst_levering_afronden: {
        Args: {
          p_levering_id: string
          p_ontvangen_op?: string
          p_regels: Json
          p_vestiging: string
        }
        Returns: Json
      }
      ontvangst_mandje_vragen: {
        Args: { p_bron_vestiging?: string; p_nu?: string; p_vestiging: string }
        Returns: {
          aantal: number
          bron: string
          controle_op: string
          deadline: string
          eenheid: string
          leverancier_id: string
          leverancier_naam: string
          naam: string
          notitie: string
          reden: string
          regel_id: string
          sinds: string
          soort: string
        }[]
      }
      ontvangst_naar_tel_eenheid: {
        Args: {
          _aantal: number
          _basis: string
          _eenheid: string
          _factor: number
          _inhoud: number
          _tel_eenheid: string
          _tel_inhoud_basis: number
          _tel_inhoud_eenheid: string
          _vorm: string
          _vorm_eenheid: string
        }
        Returns: number
      }
      ontvangst_nalevering_kandidaten: {
        Args: {
          p_artikel_id?: string
          p_artikelnummer?: string
          p_bron_vestiging: string
          p_leverancier_id: string
          p_naam?: string
          p_vestiging: string
        }
        Returns: {
          aantal: number
          eenheid: string
          naam: string
          opnieuw_besteld: boolean
          ordernummer: string
          regel_id: string
          sinds: string
          soort: string
        }[]
      }
      ontvangst_opvolging_zetten: {
        Args: {
          p_credit_status?: string
          p_factuur_check?: string
          p_factuur_ref?: string
          p_notitie?: string
          p_regel_id: string
        }
        Returns: undefined
      }
      ontvangst_ordernummer: {
        Args: { _leverancier?: string; _ref: string }
        Returns: string
      }
      ontvangst_pakbon_kooyman: {
        Args: {
          p_leverancier_id: string
          p_levering: Json
          p_vestiging: string
        }
        Returns: Json
      }
      ontvangst_pakbon_opslaan: {
        Args: {
          p_leverancier_id: string
          p_ordernummer: string
          p_pakbon_datum: string
          p_regels: Json
          p_vestiging: string
        }
        Returns: Json
      }
      ontvangst_restant_beslissen: {
        Args: {
          p_bron?: string
          p_controle_op?: string
          p_keuze: string
          p_notitie?: string
          p_regel_id: string
        }
        Returns: Json
      }
      ontvangst_restanten: {
        Args: { p_bron_vestiging?: string; p_vestiging: string }
        Returns: {
          aantal: number
          api_backorder_id: string
          artikel_id: string
          bestel_signaal_id: string
          bron: string
          controle_op: string
          eenheid: string
          leverancier_id: string
          leverancier_naam: string
          naam: string
          notitie: string
          opnieuw_besteld: boolean
          regel_id: string
          sinds: string
          soort: string
          telt_als_onderweg: boolean
          verwacht_op: string
        }[]
      }
      ontvangst_vandaag: {
        Args: {
          p_bron_vestiging?: string
          p_datum?: string
          p_ook_geleverd?: boolean
          p_vestiging: string
        }
        Returns: {
          artikelnummer: string
          basis_eenheid: string
          besteld_aantal: number
          besteld_basis: number
          eenheid: string
          eenheid_verschil: string
          geleverd_basis: number
          geleverd_vorm: string
          geleverd_vorm_id: string
          leverancier_id: string
          leverancier_naam: string
          naam: string
          open_regel_id: string
          ordernummer: string
          pakbon_aantal: number
          pakbon_artikelnummer: string
          pakbon_notitie: string
          pakbon_regel_id: string
          pakbon_status: string
          signaal_id: string
          soort: string
          te_laat: boolean
          verwachte_levering: string
          voorstel_aantal: number
        }[]
      }
      ontvangst_vorm_bij_nummer: {
        Args: {
          p_artikel_hint?: string
          p_artikelnummer: string
          p_leverancier_id: string
          p_vestiging: string
        }
        Returns: {
          artikel_id: string
          artikelnummer: string | null
          created_at: string
          deleted_at: string | null
          ean: string | null
          eenheid: string
          geblokkeerd: boolean
          geblokkeerd_reden: string | null
          id: string
          inhoud_basis: number | null
          inhoud_bron: string | null
          inhoud_eenheid: string | null
          inhoud_gecontroleerd_op: string | null
          is_standaard: boolean
          keer_besteld: number
          laatst_besteld: string | null
          leverancier_id: string | null
          prijs: number | null
          prijs_bron: string | null
          prijs_datum: string | null
          prijs_is_indicatie: boolean
          updated_at: string
          variant_code: string | null
          vestiging: string
          vorm: string
        }
        SetofOptions: {
          from: "*"
          to: "artikel_vormen"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ontvangst_waarschuwingen: {
        Args: { p_bron_vestiging?: string; p_vestiging: string }
        Returns: {
          aantal: number
          dagen: number
          leverancier_id: string
          leverancier_naam: string
          naam: string
          ordernummer: string
          ref: string
          sinds: string
          soort: string
          volgende_deadline: string
        }[]
      }
      ontvangst_zonder_order: {
        Args: {
          p_bron_vestiging?: string
          p_leverancier_id: string
          p_levering_id: string
          p_ontvangen_op?: string
          p_regels: Json
          p_vestiging: string
        }
        Returns: Json
      }
      opslag_groep_voor: {
        Args: { p_artikel_id: string; p_besteleenheid: string }
        Returns: string
      }
      prijs_artikel_zoeken: {
        Args: {
          p_artikelnummer: string
          p_leverancier: string
          p_naam: string
          p_vestiging: string
        }
        Returns: string
      }
      prijs_inhoud: {
        Args: {
          p_artikel: string
          p_leverancier: string
          p_naam: string
          p_verpakking: string
          p_vestiging: string
        }
        Returns: {
          basis: string
          inhoud: number
          verpakking: string
        }[]
      }
      prijs_signalen_bord: {
        Args: { p_vestiging: string }
        Returns: {
          artikel_id: string | null
          eenheid: string | null
          laatste_datum: string | null
          leverancier: string | null
          leverancier_id: string | null
          n_vergelijk: number | null
          naam: string | null
          normale_prijs: number | null
          nu_bron: string | null
          nu_prijs: number | null
          pijl: boolean | null
          richting: string | null
          tooltip: string | null
          verpakking: string | null
          verschil_eur: number | null
          verschil_pct: number | null
          vestiging: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "v_prijs_signaal"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      print_bridge_mark_printed: {
        Args: { _vestiging: string }
        Returns: undefined
      }
      rpc_bord_herhaal_namen: {
        Args: { p_vestiging: string }
        Returns: {
          keer: number
          norm: string
        }[]
      }
      rpc_bord_maak_concept_artikel_v2: {
        Args: { p_leverancier_id: string; p_naam: string; p_vestiging: string }
        Returns: string
      }
      rpc_bord_suggesties: {
        Args: { p_limit?: number; p_tekst: string; p_vestiging: string }
        Returns: {
          artikel_id: string
          bron: string
          leverancier_id: string
          naam: string
          score: number
          standaard_eenheid: string
          standaard_vorm: string
          vormen: Json
        }[]
      }
      rpc_cijfers_heatmap: {
        Args: { p_tot: string; p_van: string; p_vestigingen: string[] }
        Returns: {
          gem_omzet: number
          isodow: number
          n_dagen: number
          uur: number
        }[]
      }
      rpc_cijfers_heatmap_bezet: {
        Args: { p_tot: string; p_van: string; p_vestigingen: string[] }
        Returns: {
          gem_fte: number
          gem_headcount: number
          gem_omzet: number
          isodow: number
          n_dagen: number
          uur: number
        }[]
      }
      rpc_cijfers_loze_uren: {
        Args: {
          p_top?: number
          p_tot: string
          p_van: string
          p_vestigingen: string[]
        }
        Returns: {
          gem_fte: number
          gem_headcount: number
          gem_loonkosten: number
          gem_omzet: number
          isodow: number
          loonkosten_bron: string
          n_dagen: number
          pct_vangnet: number
          uur: number
          verspilling: number
          vestiging: string
        }[]
      }
      rpc_cijfers_loze_uren_v2: {
        Args: {
          p_bypass_auth?: boolean
          p_marge_pp?: number
          p_tot: string
          p_van: string
          p_vestigingen: string[]
        }
        Returns: {
          dag_loon_pct: number
          delta_fte: number
          delta_headcount: number
          doel_pct: number
          headcount_gem: number
          isodow: number
          loonkosten_bron: string
          marge_pp: number
          omzet_cluster: number
          pct_vangnet: number
          ritme_headcount: number
          ritme_omzet_cluster: number
          signaal_type: string
          team_breakdown: Json
          uur_tot: number
          uur_van: number
          verspilling: number
          vestiging: string
          werkdag: string
        }[]
      }
      rpc_cijfers_samenvatting: {
        Args: {
          p_mode?: string
          p_tot: string
          p_van: string
          p_vestigingen: string[]
        }
        Returns: Json
      }
      rpc_cijfers_tijdreeks: {
        Args: {
          p_granulariteit: string
          p_tot: string
          p_van: string
          p_vestigingen: string[]
        }
        Returns: {
          bonnen: number
          bucket: string
          omzet: number
          omzet_bron: string
          vestiging: string
        }[]
      }
      rpc_cijfers_uren_samenvatting: {
        Args: {
          p_mode?: string
          p_tot: string
          p_van: string
          p_vestigingen: string[]
        }
        Returns: Json
      }
      rpc_cijfers_uren_tijdreeks: {
        Args: {
          p_granulariteit: string
          p_tot: string
          p_van: string
          p_vestigingen: string[]
        }
        Returns: {
          bucket: string
          geplande_uren: number
          gewerkte_uren: number
          loonkosten: number
          omzet: number
          omzet_bron: string
          vestiging: string
        }[]
      }
      rpc_cijfers_weekdag_vergelijk: {
        Args: { p_tot: string; p_van: string; p_vestigingen: string[] }
        Returns: {
          delta_pct: number
          gem_periode: number
          gem_referentie: number
          isodow: number
        }[]
      }
      rpc_demo_data_wissen: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      rpc_extra_bestellen: {
        Args: {
          p_aantal: number
          p_artikel_id: string
          p_route_id: string
          p_route_type: string
          p_vestiging: string
        }
        Returns: Json
      }
      rpc_genereer_bestelvoorstel: {
        Args: { p_datum?: string; p_vestiging: string }
        Returns: Json
      }
      rpc_heeft_demo_data: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      rpc_ingredient_suggesties: {
        Args: { p_limit?: number; p_tekst: string }
        Returns: {
          id: string
          naam: string
        }[]
      }
      rpc_namen_voor_users: {
        Args: { _ids: string[] }
        Returns: {
          naam: string
          user_id: string
        }[]
      }
      rpc_sync_cron_storingen: {
        Args: Record<PropertyKey, never>
        Returns: {
          jobname: string
          melding: string
          start_time: string
          status: string
        }[]
      }
      rpc_zoek_artikel: {
        Args: { p_tekst: string; p_vestiging: string }
        Returns: {
          alias: string
          artikel_id: string
          leverancier_id: string
          naam: string
          score: number
        }[]
      }
      sticker_producten_bump: {
        Args: { _naam: string; _tht: number; _type: string }
        Returns: string
      }
      sticker_producten_bump_vestiging: {
        Args: { _naam: string; _tht: number; _type: string; _vestiging: string }
        Returns: string
      }
      sync_lease_acquire: {
        Args: { _bron: string; _holder: string; _seconds: number }
        Returns: string
      }
      sync_lease_release: {
        Args: { _bron: string; _token: string }
        Returns: undefined
      }
      taak_vervolg_config_opslaan: {
        Args: {
          p_eindactie: string
          p_instructie: string
          p_stap_koelcel: boolean
          p_stap_magazijn: boolean
          p_stap_vriezer: boolean
          p_taak_sleutel: string
          p_vestiging: string
        }
        Returns: Json
      }
      trigger_sync_edge: {
        Args: { _body: Json; _function: string }
        Returns: number
      }
      verpakking_naar_basis: {
        Args: { p_naam: string; p_verpakking: string }
        Returns: {
          basis: string
          inhoud: number
          verpakking: string
        }[]
      }
      vestiging_open_dag: {
        Args: { _datum: string; _vestiging: string }
        Returns: boolean
      }
      voorraad_artikel_groep_bepalen: {
        Args: { p_id: string; p_naam: string; p_tel_eenheid: string }
        Returns: string
      }
      voorraad_bewegingen_artikel: {
        Args: { p_artikel: string }
        Returns: {
          bron_ref: string
          bronkwaliteit: string
          datum: string
          hoeveelheid: number
          soort: string
          vestiging: string
          voorraad_artikel_id: string
        }[]
      }
      voorraad_bewegingen_lezen: {
        Args: { p_vestiging: string }
        Returns: {
          bron_ref: string
          bronkwaliteit: string
          datum: string
          hoeveelheid: number
          soort: string
          vestiging: string
          voorraad_artikel_id: string
        }[]
      }
      voorraad_bewegingen_lezen_v2: {
        Args: { p_ontvangst_vestiging?: string; p_vestiging: string }
        Returns: {
          bron_ref: string
          bronkwaliteit: string
          datum: string
          hoeveelheid: number
          soort: string
          vestiging: string
          voorraad_artikel_id: string
        }[]
      }
      voorraad_daggrens: {
        Args: { p_datum: string; p_moment: string }
        Returns: string
      }
      voorraad_effectieve_opslag_pct: {
        Args: { p_artikel: string }
        Returns: number
      }
      voorraad_hertellen_nodig: {
        Args: { p_stand: number; p_totaal: number }
        Returns: boolean
      }
      voorraad_kassa_dekking: {
        Args: { p_ids: Json; p_tot: string; p_van: string; p_vestiging: string }
        Returns: boolean
      }
      voorraad_stand_berekenen: {
        Args: { p_artikel: string; p_exclusief?: string; p_tot: string }
        Returns: {
          correcties: number
          geteld: number
          kassa: number
          laatste_telling: string
          laatste_telling_id: string
          ontvangen: number
          opslag: number
          stand: number
          volledig: boolean
        }[]
      }
      voorraad_stand_berekenen_v2: {
        Args: {
          p_artikel: string
          p_exclusief?: string
          p_ontvangst_vestiging?: string
          p_tot: string
        }
        Returns: {
          correcties: number
          geteld: number
          kassa: number
          laatste_telling: string
          laatste_telling_id: string
          ontvangen: number
          opslag: number
          stand: number
          volledig: boolean
        }[]
      }
      voorraad_telachterstand_dagen: {
        Args: { p_tot: string; p_vestiging: string }
        Returns: number
      }
      voorraad_teldeadline: { Args: { p_nu: string }; Returns: string }
      voorraad_telvragen_plannen: {
        Args: { p_datum?: string }
        Returns: number
      }
    }
    Enums: {
      allergen:
        | "gluten"
        | "schaaldieren"
        | "ei"
        | "vis"
        | "pinda"
        | "soja"
        | "melk"
        | "noten"
        | "selderij"
        | "mosterd"
        | "sesam"
        | "sulfiet"
        | "lupine"
        | "weekdieren"
      app_role:
        | "admin"
        | "manager"
        | "kitchen_staff"
        | "hr"
        | "owner"
        | "team_lead"
        | "employee"
        | "staff"
      application_status:
        | "received"
        | "screening"
        | "interview_scheduled"
        | "trial_scheduled"
        | "offer_sent"
        | "hired"
        | "rejected"
        | "reserve"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      allergen: [
        "gluten",
        "schaaldieren",
        "ei",
        "vis",
        "pinda",
        "soja",
        "melk",
        "noten",
        "selderij",
        "mosterd",
        "sesam",
        "sulfiet",
        "lupine",
        "weekdieren",
      ],
      app_role: [
        "admin",
        "manager",
        "kitchen_staff",
        "hr",
        "owner",
        "team_lead",
        "employee",
        "staff",
      ],
      application_status: [
        "received",
        "screening",
        "interview_scheduled",
        "trial_scheduled",
        "offer_sent",
        "hired",
        "rejected",
        "reserve",
      ],
    },
  },
} as const
