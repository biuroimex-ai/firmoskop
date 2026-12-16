/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RuleCode } from '../types';

// Algorytm Gaussa do wyznaczania Niedzieli Wielkanocnej
export function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = marzec, 4 = kwiecień
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

// Sprawdzenie czy dzień jest ustawowo wolny od pracy w Polsce lub jest sobotą
export function isPolishHolidayOrWeekend(date: Date): { isHoliday: boolean; name?: string } {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth(); // 0-based
  const day = date.getUTCDate();
  const dayOfWeek = date.getUTCDay(); // 0 = Sunday, 6 = Saturday

  // Sobota lub niedziela
  if (dayOfWeek === 6) {
    return { isHoliday: true, name: 'Sobota' };
  }
  if (dayOfWeek === 0) {
    return { isHoliday: true, name: 'Niedziela' };
  }

  // Wigilia Bożego Narodzenia — dzień ustawowo wolny od pracy od 2025 r.
  if (year >= 2025 && month === 11 && day === 24) {
    return { isHoliday: true, name: 'Wigilia Bożego Narodzenia' };
  }

  // Święta stałe w Polsce
  const fixedHolidays: { [key: string]: string } = {
    '01-01': 'Nowy Rok',
    '01-06': 'Święto Trzech Króli',
    '05-01': 'Święto Pracy',
    '05-03': 'Święto Konstytucji 3 Maja',
    '08-15': 'Wniebowzięcie NMP / Święto Wojska Polskiego',
    '11-01': 'Wszystkich Świętych',
    '11-11': 'Narodowe Święto Niepodległości',
    '12-25': 'Boże Narodzenie (Pierwszy Dzień)',
    '12-26': 'Boże Narodzenie (Drugi Dzień)',
  };

  const key = `${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  if (fixedHolidays[key]) {
    return { isHoliday: true, name: fixedHolidays[key] };
  }

  // Święta ruchome (oparte na Wielkanocy)
  const easter = getEasterSunday(year);
  
  // Poniedziałek Wielkanocny (Wielkanoc + 1 dzień)
  const easterMonday = new Date(easter.getTime() + 24 * 60 * 60 * 1000);
  if (
    month === easterMonday.getUTCMonth() &&
    day === easterMonday.getUTCDate()
  ) {
    return { isHoliday: true, name: 'Poniedziałek Wielkanocny' };
  }

  // Boże Ciało (Wielkanoc + 60 dni)
  const bozeCialo = new Date(easter.getTime() + 60 * 24 * 60 * 60 * 1000);
  if (
    month === bozeCialo.getUTCMonth() &&
    day === bozeCialo.getUTCDate()
  ) {
    return { isHoliday: true, name: 'Boże Ciało' };
  }

  return { isHoliday: false };
}

// Przesunięcie terminu na najbliższy dzień roboczy (Art. 57 § 5 KPA)
export function getNextWorkingDay(date: Date): { finalDate: Date; wasShifted: boolean; originalHolidayName?: string } {
  let tempDate = new Date(date.getTime());
  let wasShifted = false;
  let originalHolidayName: string | undefined;

  let check = isPolishHolidayOrWeekend(tempDate);
  if (check.isHoliday) {
    wasShifted = true;
    originalHolidayName = check.name;
    // Pętla wyszukująca pierwszy dzień roboczy
    while (check.isHoliday) {
      tempDate.setUTCDate(tempDate.getUTCDate() + 1);
      check = isPolishHolidayOrWeekend(tempDate);
    }
  }

  return { finalDate: tempDate, wasShifted, originalHolidayName };
}

// Obliczenie terminu ustawowego na podstawie art. 35 KPA
// Przy liczeniu nie uwzględnia się dnia zdarzenia (np. dnia złożenia) np. wniesienia.
export function calculateKPADeadline(
  filingDateStr: string,
  rule: RuleCode,
  opts: { specialDays?: number; excludedDays?: number } = {},
): {
  deadlineDate: string;
  isHolidayShifted: boolean;
  originalDeadlineDate: string;
  originalHolidayName?: string;
  basis: string;
} {
  const [year, month, day] = filingDateStr.split('-').map(Number);
  
  // Data startu (zdarzenia) w UTC
  const filingDate = new Date(Date.UTC(year, month - 1, day));
  
  // Zgłaszamy bazowy termin
  const targetDate = new Date(filingDate.getTime());
  let monthsToAdd = 1;
  let basis = 'Art. 35 § 3 KPA (1 miesiąc)';

  if (rule === 'skomplikowany') {
    monthsToAdd = 2;
    basis = 'Art. 35 § 3 KPA - Sprawa szczególnie skomplikowana (2 miesiące)';
  } else if (rule === 'odwolawczy') {
    monthsToAdd = 1;
    basis = 'Art. 35 § 3 KPA - Postępowanie odwoławcze (1 miesiące od wniesienia odwołania)';
  }

  // Art. 57 § 3 KPA - termin w miesiącach kończy się z upływem dnia odpowiadającego nazwą lub datą
  // Przykład: złożono 15 maja -> termin mija 15 czerwca.
  targetDate.setUTCMonth(targetDate.getUTCMonth() + monthsToAdd);

  // Sprawdzamy, czy nie przekroczyliśmy liczby dni w nowym miesiącu (np. 31 sierpnia + 1 msc = 30 września)
  const tempCheck = new Date(filingDate.getTime());
  tempCheck.setUTCMonth(tempCheck.getUTCMonth() + monthsToAdd);
  if (tempCheck.getUTCDate() !== filingDate.getUTCDate()) {
    // Jeżeli nastąpiło przeskoczenie miesiąca np. 31 sierpnia -> 1 października, ustawiamy na ostatni dzień zakładanego miesiąca
    targetDate.setUTCDate(0); // ustawia na ostatni dzień poprzedniego miesiąca
  }

  // Przepis szczególny: termin liczony w dniach (np. 65 dni — art. 35 ust. 6 Prawa budowlanego).
  // Art. 57 § 1 KPA: dnia, w którym nastąpiło zdarzenie, nie wlicza się do terminu.
  if (rule === 'szczegolny') {
    const days = Math.max(1, Math.round(opts.specialDays || 0));
    targetDate.setTime(filingDate.getTime());
    targetDate.setUTCDate(targetDate.getUTCDate() + days);
    basis = 'Przepis szczególny (' + days + ' dni)';
  }

  // Art. 35 § 5 KPA: do terminu nie wlicza się terminów na dokonanie czynności, okresów zawieszenia
  // postępowania ani opóźnień z winy strony lub z przyczyn niezależnych od organu.
  const excluded = Math.max(0, Math.round(opts.excludedDays || 0));
  if (excluded > 0) {
    targetDate.setUTCDate(targetDate.getUTCDate() + excluded);
    basis += ' + ' + excluded + ' dni nieliczonych (art. 35 § 5 KPA)';
  }

  const originalDeadlineStr = targetDate.toISOString().split('T')[0];

  // Korekta o soboty i dni wolne od pracy (Art. 57 § 5 KPA)
  const shiftResult = getNextWorkingDay(targetDate);
  const finalDeadlineStr = shiftResult.finalDate.toISOString().split('T')[0];

  return {
    deadlineDate: finalDeadlineStr,
    isHolidayShifted: shiftResult.wasShifted,
    originalDeadlineDate: originalDeadlineStr,
    originalHolidayName: shiftResult.originalHolidayName,
    basis,
  };
}

// Obliczenie liczby pozostałych dni względno zadanej daty lub dzisiaj
export function getDaysRemaining(deadlineDateStr: string, relativeToDateStr: string): number {
  const [dy, dm, dd] = deadlineDateStr.split('-').map(Number);
  const [ry, rm, rd] = relativeToDateStr.split('-').map(Number);

  const deadline = Date.UTC(dy, dm - 1, dd);
  const relative = Date.UTC(ry, rm - 1, rd);

  const diffTime = deadline - relative;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().split('T')[0];
}

