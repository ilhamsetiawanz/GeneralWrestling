import { DialogueGraph, Wrestler } from '../types/game';

export interface DialogueContextInfo {
  promotionName?: string;
  tvDealPerWeek?: number;
  prestige?: number;
}

/**
 * Generates a managerial branching discussion graph tailored to the wrestler's current
 * morale, alignment, move/finisher, and promotion stage (backyard vs TV).
 */
export function buildWrestlerDialogueGraph(
  wrestler: Wrestler,
  context?: DialogueContextInfo
): DialogueGraph {
  const highEgo = wrestler.traits.includes('Egois');
  const lowMorale = wrestler.morale < 65;
  const targetTurn = wrestler.alignment === 'Face' ? 'Heel' : 'Face';
  const noTvYet = (context?.tvDealPerWeek ?? 0) === 0;

  return {
    id: `dlg-${wrestler.id}`,
    title: `Diskusi Ruang Promotor: ${wrestler.name}`,
    start: 'greeting',
    vars: {
      morale: wrestler.morale,
      is_champ: wrestler.isChampion,
      has_promise: wrestler.promises.some((p) => !p.fulfilled),
      no_tv: noTvYet,
    },
    nodes: {
      greeting: {
        speaker: wrestler.name,
        mood: lowMorale ? 'hit' : 'idle',
        line: lowMorale
          ? `"Bos, akhirnya kita bicara. Jujur, belakangan ini saya kurang puas dengan arah karier saya di sini."`
          : noTvYet
            ? `"Pagi Bos! Meski kita masih main di ring belakang tanpa kamera TV, semangat anak-anak di ruang ganti luar biasa!"`
            : `"Ada yang bisa saya bantu, Bos? Saya selalu siap tampil maksimal untuk show minggu ini."`,
        choices: [
          {
            text: 'Puji performa & dedikasinya di atas ring (+Morale)',
            to: 'praise_reply',
            effect: { moraleDelta: 7, momentumDelta: 3 },
          },
          {
            text: `Bahas Finisher "${wrestler.finisher}" & gaya bertarungnya`,
            to: 'move_talk',
          },
          {
            text: `Ajak ubah karakter menjadi ${targetTurn} (Alignment Turn)`,
            to: 'turn_pitch',
          },
          {
            text: 'Bakar semangat tim belakang ring (Target Kontrak Streaming)',
            to: 'backyard_pep',
            if: 'no_tv',
            effect: { moraleDelta: 6, momentumDelta: 5 },
          },
          {
            text: 'Berikan Janji Push / Peluang Main Event (Dalam 4 Minggu)',
            to: 'promise_reply',
            if: '!has_promise',
            effect: {
              moraleDelta: 10,
              promise: {
                type: 'main_event',
                description: `Tampil di Main Event untuk ${wrestler.name}`,
                weeks: 4,
              },
            },
          },
          {
            text: 'Tuntut disiplin latihan lebih keras (Peringatan)',
            to: 'warn_reply',
            effect: { moraleDelta: highEgo ? -9 : -3, momentumDelta: 4, pushWarn: true },
          },
          {
            text: 'Tutup pembicaraan untuk saat ini',
            to: 'end_node',
          },
        ],
      },
      praise_reply: {
        speaker: wrestler.name,
        mood: 'victory',
        line: `"Terima kasih banyak, Bos! Dipercaya seperti ini bikin semangat saya naik berlipat ganda. Saya siap bawa pulang 5 bintang!"`,
        next: 'end_node',
      },
      move_talk: {
        speaker: wrestler.name,
        mood: 'move_aerial',
        line: `"Andalan saya, ${wrestler.finisher}, sedang saya asah terus! Kalau Bos ingin menyesuaikan gaya atau tampilan saya, ubah saja lewat menu Kustomisasi di profil."`,
        choices: [
          {
            text: 'Mantap! Fokuskan latihan pada finisher-mu minggu ini (+Momentum)',
            to: 'praise_reply',
            effect: { momentumDelta: 6, moraleDelta: 3 },
          },
          {
            text: 'Kembali ke topik lain',
            to: 'greeting',
          },
        ],
      },
      backyard_pep: {
        speaker: wrestler.name,
        mood: 'taunt',
        line: `"Siap Bos! Suatu hari kita bakal keluar dari gudang belakang ini, masuk TV nasional, dan bikin semua orang hafal nama ${context?.promotionName ?? 'promosi ini'}!"`,
        next: 'end_node',
      },
      turn_pitch: {
        speaker: wrestler.name,
        mood: 'taunt',
        line:
          targetTurn === 'Heel'
            ? `"Menjadi Heel? Hmm... membuang rasa iba dan membuat penonton membenci saya mungkin memang jalan tercepat menuju puncak!"`
            : `"Menjadi Face dan bertarung untuk dukungan fans? Baik, saya siap membuka lembaran baru dan menjadi pahlawan mereka!"`,
        choices: [
          {
            text: `Setujui! Mulai minggu ini kamu resmi jadi ${targetTurn}`,
            to: 'turn_confirmed',
            effect: { alignmentChange: targetTurn, moraleDelta: 4, momentumDelta: 5 },
          },
          {
            text: 'Tunda dulu, pertahankan karaktermu sekarang',
            to: 'greeting',
          },
        ],
      },
      turn_confirmed: {
        speaker: wrestler.name,
        mood: 'taunt',
        line: `"Deal, Bos! Tunggu aksi ${targetTurn} saya di show berikutnya. "${wrestler.catchphrase}""`,
        next: 'end_node',
      },
      promise_reply: {
        speaker: wrestler.name,
        mood: 'victory',
        line: `"Itu yang ingin saya dengar! Saya pegang janji Main Event Anda dalam 4 minggu ke depan. Jangan kecewakan saya, Bos."`,
        next: 'end_node',
      },
      warn_reply: {
        speaker: wrestler.name,
        mood: highEgo ? 'hit' : 'idle',
        line: highEgo
          ? `"Berani-beraninya mengkritik saya? Hati-hati, saya punya banyak opsi di luar sana!"`
          : `"Baik, Bos. Saya terima masukannya dan akan perbaiki kondisi serta teknik saya di gym."`,
        next: 'end_node',
      },
      end_node: {
        speaker: wrestler.name,
        mood: 'idle',
        line: `"Sampai jumpa di arena, Bos."`,
        end: true,
      },
    },
  };
}

export function evaluateConditionExpr(
  expr: string | undefined,
  vars: Record<string, string | number | boolean>
): boolean {
  if (!expr) return true;
  const trimmed = expr.trim();
  if (trimmed.startsWith('!')) {
    const key = trimmed.slice(1).trim();
    return !vars[key];
  }
  return Boolean(vars[trimmed]);
}
