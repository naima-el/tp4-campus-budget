import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Categorie = 'Cours' | 'Transport' | 'Vie';

type Depense = {
  id: number;
  libelle: string;
  montant: number;
  categorie: Categorie;
  validee: boolean;
};

type FiltreType = 'Toutes' | 'En attente';

const BUDGET_INITIAL = 200;
const CATEGORIES: Categorie[] = ['Cours', 'Transport', 'Vie'];

const DEPENSES_INITIALES: Depense[] = [
  { id: 1, libelle: 'Cahier', montant: 35, categorie: 'Cours', validee: true },
  { id: 2, libelle: 'Transport', montant: 20, categorie: 'Transport', validee: false },
  { id: 3, libelle: 'Livre', montant: 120, categorie: 'Cours', validee: true },
  { id: 4, libelle: 'Café', montant: 15, categorie: 'Vie', validee: false },
];

function formatMad(valeur: number): string {
  const arrondi = Math.round(valeur * 100) / 100;
  return Number.isInteger(arrondi) ? `${arrondi}` : `${arrondi}`;
}

function analyserMontant(texteMontant: string): { ok: true; valeur: number } | { ok: false; message: string } {
  const propre = texteMontant.trim();
  if (!propre) {
    return { ok: false, message: 'Veuillez saisir un montant.' };
  }

  const normalise = propre.replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalise)) {
    return { ok: false, message: 'Montant invalide : saisissez un nombre positif.' };
  }

  const parties = normalise.split('.');
  if (parties.length === 2 && parties[1].length > 2) {
    return { ok: false, message: 'Maximum deux chiffres après la virgule.' };
  }

  const valeur = Number(normalise);
  if (!Number.isFinite(valeur) || valeur <= 0) {
    return { ok: false, message: 'Le montant doit être strictement supérieur à 0.' };
  }

  return { ok: true, valeur: Math.round(valeur * 100) / 100 };
}

export default function App() {
  const [depenses, setDepenses] = useState<Depense[]>(DEPENSES_INITIALES);
  const [prochainId, setProchainId] = useState<number>(5);

  const [libelle, setLibelle] = useState<string>('');
  const [montantTexte, setMontantTexte] = useState<string>('');
  const [categorie, setCategorie] = useState<Categorie>('Cours');

  const [editingId, setEditingId] = useState<number | null>(null);
  const [filtre, setFiltre] = useState<FiltreType>('Toutes');
  const [erreur, setErreur] = useState<string | null>(null);

  const stats = useMemo(() => {
    const nombre = depenses.length;
    const total = depenses.reduce((acc, item) => acc + item.montant, 0);
    const valide = depenses
      .filter((item) => item.validee)
      .reduce((acc, item) => acc + item.montant, 0);
    const enAttente = depenses
      .filter((item) => !item.validee)
      .reduce((acc, item) => acc + item.montant, 0);

    const totalArrondi = Math.round(total * 100) / 100;
    const valideArrondi = Math.round(valide * 100) / 100;
    const enAttenteArrondi = Math.round(enAttente * 100) / 100;
    const differenceBudget = Math.round((BUDGET_INITIAL - totalArrondi) * 100) / 100;

    return {
      nombre,
      total: totalArrondi,
      valide: valideArrondi,
      enAttente: enAttenteArrondi,
      differenceBudget,
    };
  }, [depenses]);

  const depensesVisibles = useMemo(() => {
    if (filtre === 'En attente') {
      return depenses.filter((item) => !item.validee);
    }
    return depenses;
  }, [depenses, filtre]);

  function reinitialiserFormulaire() {
    setLibelle('');
    setMontantTexte('');
    setCategorie('Cours');
    setEditingId(null);
    setErreur(null);
  }

  function handleSoumettre() {
    const libelleNettoye = libelle.trim();
    if (!libelleNettoye) {
      setErreur('Le libellé ne peut pas être vide.');
      return;
    }

    const resultatMontant = analyserMontant(montantTexte);
    if (!resultatMontant.ok) {
      setErreur(resultatMontant.message);
      return;
    }

    if (editingId !== null) {
      setDepenses((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                libelle: libelleNettoye,
                montant: resultatMontant.valeur,
                categorie,
              }
            : item
        )
      );
      reinitialiserFormulaire();
      return;
    }

    const nouvelleDepense: Depense = {
      id: prochainId,
      libelle: libelleNettoye,
      montant: resultatMontant.valeur,
      categorie,
      validee: false,
    };

    setDepenses((prev) => [...prev, nouvelleDepense]);
    setProchainId((prev) => prev + 1);
    reinitialiserFormulaire();
  }

  function handleCommencerModification(depense: Depense) {
    setEditingId(depense.id);
    setLibelle(depense.libelle);
    setMontantTexte(String(depense.montant));
    setCategorie(depense.categorie);
    setErreur(null);
  }

  function handleAnnulerModification() {
    reinitialiserFormulaire();
  }

  function handleBasculerValidation(id: number) {
    setDepenses((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, validee: !item.validee } : item
      )
    );
  }

  function handleSupprimer(id: number) {
    setDepenses((prev) => prev.filter((item) => item.id !== id));
    if (editingId === id) {
      reinitialiserFormulaire();
    }
  }

  const texteBudget =
    stats.differenceBudget < 0
      ? `Budget dépassé de ${formatMad(Math.abs(stats.differenceBudget))} MAD`
      : `Budget restant : ${formatMad(stats.differenceBudget)} MAD`;

  const estDepasse = stats.differenceBudget < 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>CampusBudget</Text>
          <Text style={styles.subtitle}>
            Dépenses : {stats.nombre} · Total : {formatMad(stats.total)} MAD
          </Text>
          <Text style={[styles.budgetText, estDepasse && styles.budgetDepasse]}>
            {texteBudget}
          </Text>
          <Text style={styles.subStats}>
            Validé : {formatMad(stats.valide)} MAD · En attente : {formatMad(stats.enAttente)} MAD
          </Text>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>
            {editingId !== null ? 'Modifier la dépense' : 'Nouvelle dépense'}
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Libellé (ex. Cahier)"
            value={libelle}
            onChangeText={(text) => {
              setLibelle(text);
              if (erreur) setErreur(null);
            }}
          />

          <TextInput
            style={styles.input}
            placeholder="Montant en MAD (ex. 12,5)"
            keyboardType="decimal-pad"
            value={montantTexte}
            onChangeText={(text) => {
              setMontantTexte(text);
              if (erreur) setErreur(null);
            }}
          />

          <View style={styles.categoryRow}>
            {CATEGORIES.map((cat) => {
              const active = categorie === cat;
              return (
                <Pressable
                  key={cat}
                  style={[styles.categoryBtn, active && styles.categoryBtnActive]}
                  onPress={() => setCategorie(cat)}
                >
                  <Text style={[styles.categoryText, active && styles.categoryTextActive]}>
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {erreur ? <Text style={styles.errorText}>{erreur}</Text> : null}

          <View style={styles.formActions}>
            <Pressable style={styles.primaryBtn} onPress={handleSoumettre}>
              <Text style={styles.primaryBtnText}>
                {editingId !== null ? 'Enregistrer' : 'Ajouter'}
              </Text>
            </Pressable>

            {editingId !== null ? (
              <Pressable style={styles.secondaryBtn} onPress={handleAnnulerModification}>
                <Text style={styles.secondaryBtnText}>Annuler</Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        <View style={styles.filterRow}>
          {(['Toutes', 'En attente'] as FiltreType[]).map((nomFiltre) => {
            const active = filtre === nomFiltre;
            return (
              <Pressable
                key={nomFiltre}
                style={[styles.filterBtn, active && styles.filterBtnActive]}
                onPress={() => setFiltre(nomFiltre)}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {nomFiltre}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <FlatList
          data={depensesVisibles}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                {filtre === 'En attente'
                  ? 'Aucune dépense en attente.'
                  : 'Aucune dépense enregistrée.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const enEdition = editingId === item.id;
            return (
              <View style={[styles.card, enEdition && styles.cardEditing]}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>
                    {item.libelle} : {formatMad(item.montant)} MAD
                  </Text>
                  <Text style={[styles.badge, item.validee ? styles.badgeValid : styles.badgePending]}>
                    {item.validee ? 'Validée' : 'En attente'}
                  </Text>
                </View>

                <Text style={styles.cardMeta}>Catégorie : {item.categorie}</Text>

                <View style={styles.cardActions}>
                  <Pressable
                    style={styles.actionBtn}
                    onPress={() => handleBasculerValidation(item.id)}
                  >
                    <Text style={styles.actionBtnText}>
                      {item.validee ? 'Remettre en attente' : 'Valider'}
                    </Text>
                  </Pressable>

                  <Pressable
                    style={styles.actionBtn}
                    onPress={() => handleCommencerModification(item)}
                  >
                    <Text style={styles.actionBtnText}>Modifier</Text>
                  </Pressable>

                  <Pressable
                    style={[styles.actionBtn, styles.deleteBtn]}
                    onPress={() => handleSupprimer(item.id)}
                  >
                    <Text style={[styles.actionBtnText, styles.deleteBtnText]}>Supprimer</Text>
                  </Pressable>
                </View>
              </View>
            );
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f3f6fb',
  },
  container: {
    flex: 1,
    padding: 14,
  },
  header: {
    backgroundColor: '#123b82',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  title: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    color: '#e6eefc',
    fontSize: 14,
    fontWeight: '600',
  },
  budgetText: {
    color: '#c8f7dc',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  budgetDepasse: {
    color: '#ffd1d1',
  },
  subStats: {
    color: '#d3e1f8',
    fontSize: 12,
    marginTop: 4,
  },
  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#dfe6f2',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1b2a4a',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#f8fafd',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: '#0f172a',
    marginBottom: 8,
  },
  categoryRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  categoryBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#123b82',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  categoryBtnActive: {
    backgroundColor: '#123b82',
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#123b82',
  },
  categoryTextActive: {
    color: '#ffffff',
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  formActions: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#123b82',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  secondaryBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#64748b',
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: '#334155',
    fontWeight: '600',
    fontSize: 14,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  filterBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
  },
  filterBtnActive: {
    backgroundColor: '#1e40af',
  },
  filterText: {
    fontWeight: '700',
    color: '#334155',
    fontSize: 13,
  },
  filterTextActive: {
    color: '#ffffff',
  },
  listContent: {
    paddingBottom: 24,
    gap: 8,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#dfe6f2',
  },
  cardEditing: {
    borderColor: '#123b82',
    borderWidth: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    flexShrink: 1,
  },
  badge: {
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  badgeValid: {
    backgroundColor: '#dcfce7',
    color: '#166534',
  },
  badgePending: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
  },
  cardMeta: {
    fontSize: 12,
    color: '#475569',
    marginTop: 4,
    marginBottom: 8,
  },
  cardActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  actionBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: '#eef2ff',
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1e3a8a',
  },
  deleteBtn: {
    backgroundColor: '#fee2e2',
  },
  deleteBtnText: {
    color: '#991b1b',
  },
  emptyBox: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#dfe6f2',
  },
  emptyText: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '600',
  },
});