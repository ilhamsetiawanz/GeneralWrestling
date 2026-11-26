import {
  CardRole,
  ContractClause,
  ContractOffer,
  NegotiationSession,
  ScoutProspect,
  Wrestler,
} from '../types/game';
import { calculateOverall, getEstimatedMarketWage } from './wrestlerUtils';

const ROLE_ORDER: Record<CardRole, number> = {
  Opener: 1,
  Midcard: 2,
  'Upper Midcard': 3,
  'Main Eventer': 4,
};

export function startNegotiationForRoster(
  wrestler: Wrestler,
  competingBid?: number
): NegotiationSession {
  const ovr = calculateOverall(wrestler.attributes);
  const market = getEstimatedMarketWage(ovr, wrestler.popularity, wrestler.contract.role);
  const minWage = Math.max(wrestler.contract.weeklyWage, Math.round(market * 0.92), competingBid ?? 0);

  return {
    targetType: 'roster',
    targetId: wrestler.id,
    targetName: wrestler.name,
    patience: 100,
    round: 1,
    status: 'active',
    feedback: competingBid
      ? `"Bos, promosi rival menawari saya $${competingBid}/minggu! Anda harus menandinginya agar saya bertahan."`
      : `"Saya senang di sini, Bos, tapi saya ingin gaji yang sepadan dengan kontribusi saya."`,
    currentOffer: {
      weeklyWage: Math.max(wrestler.contract.weeklyWage, market, competingBid ?? 0),
      signingBonus: 1500,
      weeks: 28,
      role: wrestler.contract.role,
      clauses: [...wrestler.contract.clauses],
    },
    minimumAcceptableWage: minWage,
    desiredRole: wrestler.contract.role,
    desiredClauses: [...wrestler.contract.clauses],
  };
}

export function startNegotiationForProspect(prospect: ScoutProspect): NegotiationSession {
  return {
    targetType: 'prospect',
    targetId: prospect.id,
    targetName: prospect.name,
    patience: 100,
    round: 1,
    status: 'active',
    feedback: `"Promosi Anda terlihat menjanjikan. Mari kita bahas gaji mingguan dan peran saya di roster."`,
    currentOffer: {
      weeklyWage: prospect.desiredWage,
      signingBonus: 1000,
      weeks: prospect.desiredWeeks,
      role: prospect.desiredRole,
      clauses: [...prospect.desiredClauses],
    },
    minimumAcceptableWage: Math.round(prospect.desiredWage * 0.9),
    desiredRole: prospect.desiredRole,
    desiredClauses: [...prospect.desiredClauses],
  };
}

export function evaluateContractOffer(
  session: NegotiationSession,
  offer: ContractOffer,
  availableCash: number
): NegotiationSession {
  if (session.status !== 'active') return session;

  if (offer.signingBonus > availableCash) {
    return {
      ...session,
      feedback: 'Kas promosi tidak cukup untuk membayar Signing Bonus sebesar itu!',
    };
  }

  let score = 0;
  const reasons: string[] = [];

  // Wage evaluation (signing bonus cushions wage slightly)
  const effectiveWeekly = offer.weeklyWage + Math.round(offer.signingBonus / Math.max(12, offer.weeks));
  const wageRatio = effectiveWeekly / Math.max(500, session.minimumAcceptableWage);

  if (wageRatio >= 1.05) {
    score += 55;
  } else if (wageRatio >= 0.98) {
    score += 42;
  } else if (wageRatio >= 0.88) {
    score += 24;
    reasons.push('gaji mingguan masih agak di bawah ekspektasi');
  } else {
    score += 8;
    reasons.push('tawaran gaji terlalu rendah');
  }

  // Role evaluation
  const roleDiff = ROLE_ORDER[offer.role] - ROLE_ORDER[session.desiredRole];
  if (roleDiff >= 0) {
    score += 25;
  } else if (roleDiff === -1) {
    score += 12;
    reasons.push(`saya mengincar posisi minimal ${session.desiredRole}`);
  } else {
    reasons.push(`posisi ${offer.role} terlalu merendahkan status saya`);
  }

  // Clauses evaluation
  const missingClauses = session.desiredClauses.filter((c) => !offer.clauses.includes(c));
  if (missingClauses.length === 0) {
    score += 20;
  } else {
    score += Math.max(0, 20 - missingClauses.length * 12);
    reasons.push(`saya butuh klausul ${missingClauses.join(', ')}`);
  }

  // Bonus clauses boost acceptance
  const extraClauses = offer.clauses.filter((c) => !session.desiredClauses.includes(c));
  score += extraClauses.length * 6;

  if (score >= 82) {
    return {
      ...session,
      currentOffer: offer,
      round: session.round + 1,
      status: 'accepted',
      feedback: `"Kesepakatan tercapai! Saya siap menandatangani kontrak ini dan memberikan 100% di atas ring!"`,
    };
  }

  const patienceDrop = score >= 65 ? 20 : score >= 45 ? 32 : 45;
  const nextPatience = Math.max(0, session.patience - patienceDrop);

  if (nextPatience <= 0) {
    return {
      ...session,
      currentOffer: offer,
      patience: 0,
      round: session.round + 1,
      status: 'walked_away',
      feedback: `"Maaf Bos, kita tidak menemukan titik temu. Saya cabut dari meja perundingan."`,
    };
  }

  return {
    ...session,
    currentOffer: offer,
    patience: nextPatience,
    round: session.round + 1,
    feedback:
      reasons.length > 0
        ? `"Belum cocok, Bos — ${reasons.join(' dan ')}. Coba perbaiki tawarannya."`
        : `"Hampir sepakat, naikkan sedikit lagi gaji atau tambahkan bonus agar saya tanda tangan."`,
  };
}

export const ALL_CONTRACT_CLAUSES: ContractClause[] = [
  'Merch Cut',
  'Main Event Guarantee',
  'Light Schedule',
  'Creative Control',
];
