/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  mockCompanies,
  mockCases,
  mockTimelineEvents,
  mockResolutions,
  mockMeetings,
  mockPowersOfAttorney,
  mockCyclicalDuties,
} from './data/mockData';
import {
  Company,
  Case,
  TimelineEvent,
  Resolution,
  Meeting,
  PowerOfAttorney,
  CyclicalDuty,
  UserRole,
  ResolutionStatus,
  MeetingStatus,
  CompanyDocument,
} from './types';
import Sidebar from './components/Sidebar';
import { RoleAccessBanner, RolesMatrix } from './components/RoleAccess';
import DeviceAndPrivacy from './components/DeviceAndPrivacy';
import { NoticeHost, showNotice } from './components/AppDialog';
import { LegalHost } from './components/LegalDialog';
import GettingStarted from './components/GettingStarted';
import AppTour from './components/AppTour';
import { consumeSampleRequest, isGuideDone, setGuideDone } from './utils/onboarding';
import DocumentsView from './components/DocumentsView';
import ComplianceView from './components/ComplianceView';
import NotaryView from './components/NotaryView';
import SigningView from './components/SigningView';
import { canView, guardReadOnlyClick } from './utils/roles';
import Dashboard from './components/Dashboard';
import CompanyManager from './components/CompanyManager';
import CaseManager from './components/CaseManager';
import CorporateGov from './components/CorporateGov';
import CalendarView from './components/CalendarView';
import TemplatesView from './components/TemplatesView';
import SettingsView from './components/SettingsView';

// Firebase imports
import { onAuthStateChanged, User, signOut } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from './utils/firebase';
// S8b: warstwa danych z trybem chmurowym (Firestore) i wyłącznie lokalnym
import { collection, onSnapshot, setDoc, doc, deleteDoc, getDocs, isLocalMode, LOCAL_UID, setStorageMode } from './utils/dataStore';
import Login from './components/Login';
import Landing from './components/Landing'; // S17: publiczna strona startowa
import LegalPage, { legalDocFromPath } from './components/LegalPage'; // audyt 16.12: /regulamin, /polityka-prywatnosci
import { SecurityKeyGate, SecurityKeySettings } from './components/SecurityKey';
import { isSecondFactorRequired, isSessionVerified, clearAllSessions } from './utils/webauthn';
import WelcomeCard from './components/WelcomeCard';
// S16: plany Start / Pro
import { usePlan, lockReason, canUseRoles, companyLimit } from './utils/plans';
import { TrialBanner, PlanLockScreen, PlanSettings } from './components/PlanGate';
import { Loader2, Menu } from 'lucide-react';

export default function App() {
  // Stan sesji użytkownika
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  // S13: drugi składnik (klucz sprzętowy) potwierdzony w tej sesji
  const [secondFactorOk, setSecondFactorOk] = useState(false);
  // K1: przewodnik „Jak zacząć” pokazywany do czasu zamknięcia
  const [guideOpen, setGuideOpen] = useState(false);
  // K1b: interaktywny przewodnik (kropka pokazująca, co kliknąć); null = wyłączony
  const [tourAt, setTourAt] = useState<number | null>(null);
  useEffect(() => {
    if (user) setGuideOpen(!isGuideDone(user.uid));
  }, [user]);
  const [dataLoading, setDataLoading] = useState(false);

  // Stany bazowe bazy danych Firestore (synchronized states)
  const [companies, setCompanies] = useState<Company[]>([]);
  const [cases, setCases] = useState<Case[]>([]);
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [resolutions, setResolutions] = useState<Resolution[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [poas, setPoas] = useState<PowerOfAttorney[]>([]);
  const [duties, setDuties] = useState<CyclicalDuty[]>([]);

  // Stany techniczne aplikacji
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [currentRole, setCurrentRole] = useState<UserRole>('zarząd');
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>('case-1');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>('co-1');
  const [testDateStr, setTestDateStr] = useState<string>(() => {
    // S4: domyślnie dzisiejsza data; symulator daty w menu nadal pozwala ją zmienić
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  // Audyt 16.12: motyw zapamiętany na urządzeniu, a przy pierwszej wizycie zgodny z ustawieniem systemu
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('eisma_theme');
      if (saved === 'dark' || saved === 'light') return saved === 'dark';
      return window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : false;
    } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem('eisma_theme', isDarkMode ? 'dark' : 'light'); } catch { /* brak pamięci */ }
  }, [isDarkMode]);
  // M1: stan wysuwanego menu na mobile/tablet
  const [isMobileNavOpen, setIsMobileNavOpen] = useState<boolean>(false);

  // S17: niezalogowany gość widzi stronę startową; kto już korzystał z aplikacji — od razu logowanie
  const [publicView, setPublicView] = useState<'landing' | 'login' | 'register'>(() => {
    try {
      if (window.location.hash === '#logowanie') return 'login';
      return localStorage.getItem('eisma_seen_app') ? 'login' : 'landing';
    } catch { return 'landing'; }
  });
  useEffect(() => {
    if (user) { try { localStorage.setItem('eisma_seen_app', '1'); } catch { /* brak dostępu do pamięci */ } }
  }, [user]);

  // S16: plan użytkownika (okres próbny / Start / Pro / wygasły) i blokada modułów spoza planu
  const planState = usePlan(user, isLocalMode());
  const planLock = lockReason(planState.plan, activeTab);
  const openPlans = () => {
    setActiveTab('settings');
    setIsMobileNavOpen(false);
    setTimeout(() => document.getElementById('plan-i-platnosci')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
  };
  // S16: role i wielu użytkowników tylko w planie Pro — w Start zawsze Właściciel / Zarząd
  useEffect(() => {
    if (!canUseRoles(planState.plan) && currentRole !== 'zarząd') setCurrentRole('zarząd');
  }, [planState.plan, currentRole]);

  // Audyt 16.12: w trybie chmurowym data terminów = dzisiaj, rola = Właściciel / Zarząd (symulacja tylko w demo)
  useEffect(() => {
    if (isLocalMode()) return;
    const d = new Date();
    const today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    if (testDateStr !== today) setTestDateStr(today);
  }, [user, testDateStr]);

  // S5: po zmianie roli moduł bez dostępu przełącza się na Dashboard
  useEffect(() => {
    if (!canView(currentRole, activeTab)) {
      setActiveTab('dashboard');
    }
  }, [currentRole, activeTab]);

  // S4: jeden stan motywu — klasa .dark na <html> steruje wariantami dark:
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  // 1. Obserwowanie stanu zalogowania
  useEffect(() => {
    // S8b: tryb lokalny — praca bez konta, dane wyłącznie na tym urządzeniu
    if (isLocalMode()) {
      setUser({ uid: LOCAL_UID, email: null, isAnonymous: true } as unknown as User);
      setAuthChecking(false);
      setActiveTab('dashboard');
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setSecondFactorOk(false);
      if (!currentUser) clearAllSessions(); // S13: po wylogowaniu klucz trzeba potwierdzić ponownie
      setAuthChecking(false);
      if (currentUser) {
        setActiveTab('dashboard'); // M3: po zalogowaniu/demo zawsze Dashboard
      }
    });
    return () => unsubscribe();
  }, []);

  // 2. Automatyczne zasiewanie i synchronizacja Firestore dla zalogowanego użytkownika
  useEffect(() => {
    if (!user) {
      setCompanies([]);
      setCases([]);
      setEvents([]);
      setResolutions([]);
      setMeetings([]);
      setPoas([]);
      setDuties([]);
      return;
    }

    const uid = user.uid;
    setDataLoading(true);
    const unsubscribes: (() => void)[] = [];

    const verifyAndSeed = async () => {
      try {
        const path = `users/${uid}/companies`;
        const colRef = collection(db, 'users', uid, 'companies');
        const snap = await getDocs(colRef).catch((err) => {
          handleFirestoreError(err, OperationType.GET, path);
        });

        // K1: dane przykładowe tylko na życzenie (przycisk „Wypróbuj bez konta” lub „Wczytaj dane przykładowe”).
        // Nowe konto klienta startuje puste; konto demo ze wspólnym hasłem zostało usunięte z aplikacji.
        const wantsSample = consumeSampleRequest(uid);
        if (snap && snap.empty && wantsSample) {
          
          // Seed Spółki
          for (const item of mockCompanies) {
            const p = `users/${uid}/companies/${item.id}`;
            await setDoc(doc(db, 'users', uid, 'companies', item.id), item).catch((err) => {
              handleFirestoreError(err, OperationType.WRITE, p);
            });
          }
          // Seed Sprawy KPA
          for (const item of mockCases) {
            const p = `users/${uid}/cases/${item.id}`;
            await setDoc(doc(db, 'users', uid, 'cases', item.id), item).catch((err) => {
              handleFirestoreError(err, OperationType.WRITE, p);
            });
          }
          // Seed Zdarzenia
          for (const item of mockTimelineEvents) {
            const p = `users/${uid}/events/${item.id}`;
            await setDoc(doc(db, 'users', uid, 'events', item.id), item).catch((err) => {
              handleFirestoreError(err, OperationType.WRITE, p);
            });
          }
          // Seed Uchwały
          for (const item of mockResolutions) {
            const p = `users/${uid}/resolutions/${item.id}`;
            await setDoc(doc(db, 'users', uid, 'resolutions', item.id), item).catch((err) => {
              handleFirestoreError(err, OperationType.WRITE, p);
            });
          }
          // Seed Zgromadzenia
          for (const item of mockMeetings) {
            const p = `users/${uid}/meetings/${item.id}`;
            await setDoc(doc(db, 'users', uid, 'meetings', item.id), item).catch((err) => {
              handleFirestoreError(err, OperationType.WRITE, p);
            });
          }
          // Seed Pełnomocnictwa
          for (const item of mockPowersOfAttorney) {
            const p = `users/${uid}/poas/${item.id}`;
            await setDoc(doc(db, 'users', uid, 'poas', item.id), item).catch((err) => {
              handleFirestoreError(err, OperationType.WRITE, p);
            });
          }
          // Seed Obowiązki
          for (const item of mockCyclicalDuties) {
            const p = `users/${uid}/duties/${item.id}`;
            await setDoc(doc(db, 'users', uid, 'duties', item.id), item).catch((err) => {
              handleFirestoreError(err, OperationType.WRITE, p);
            });
          }
        }
      } catch (err) {
        console.error('Błąd podczas ładowania lub tworzenia bazy pierwotnej:', err);
      } finally {
        setDataLoading(false);
      }
    };

    verifyAndSeed().then(() => {
      // Rejestracja subskrypcji onSnapshot (real-time sync)
      const unsubCos = onSnapshot(collection(db, 'users', uid, 'companies'), (snapshot) => {
        const list: Company[] = [];
        snapshot.forEach((doc) => list.push(doc.data() as Company));
        setCompanies(list);
      }, (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/companies`);
      });
      unsubscribes.push(unsubCos);

      const unsubCases = onSnapshot(collection(db, 'users', uid, 'cases'), (snapshot) => {
        const list: Case[] = [];
        snapshot.forEach((doc) => list.push(doc.data() as Case));
        setCases(list);
      }, (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/cases`);
      });
      unsubscribes.push(unsubCases);

      const unsubEvents = onSnapshot(collection(db, 'users', uid, 'events'), (snapshot) => {
        const list: TimelineEvent[] = [];
        snapshot.forEach((doc) => list.push(doc.data() as TimelineEvent));
        setEvents(list);
      }, (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/events`);
      });
      unsubscribes.push(unsubEvents);

      const unsubRes = onSnapshot(collection(db, 'users', uid, 'resolutions'), (snapshot) => {
        const list: Resolution[] = [];
        snapshot.forEach((doc) => list.push(doc.data() as Resolution));
        setResolutions(list);
      }, (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/resolutions`);
      });
      unsubscribes.push(unsubRes);

      const unsubMeet = onSnapshot(collection(db, 'users', uid, 'meetings'), (snapshot) => {
        const list: Meeting[] = [];
        snapshot.forEach((doc) => list.push(doc.data() as Meeting));
        setMeetings(list);
      }, (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/meetings`);
      });
      unsubscribes.push(unsubMeet);

      const unsubPoas = onSnapshot(collection(db, 'users', uid, 'poas'), (snapshot) => {
        const list: PowerOfAttorney[] = [];
        snapshot.forEach((doc) => list.push(doc.data() as PowerOfAttorney));
        setPoas(list);
      }, (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/poas`);
      });
      unsubscribes.push(unsubPoas);

      const unsubDuties = onSnapshot(collection(db, 'users', uid, 'duties'), (snapshot) => {
        const list: CyclicalDuty[] = [];
        snapshot.forEach((doc) => list.push(doc.data() as CyclicalDuty));
        setDuties(list);
      }, (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/duties`);
      });
      unsubscribes.push(unsubDuties);
    });

    return () => {
      unsubscribes.forEach((unsub) => unsub());
    };
  }, [user]);

  // Handlers dla Spółek
  const addNewCompany = async (co: Company) => {
    if (!user) return;
    // S16: limit spółek w planie Start (dotyczy tylko dodawania nowych spółek)
    const isNewCompany = !companies.some((c) => c.id === co.id);
    if (isNewCompany && activeCompanies.length >= companyLimit(planState.plan)) {
      if (planState.plan === 'local') showNotice('Limit trybu lokalnego', 'Tryb lokalny obejmuje 1 spółkę. Załóż konto, aby dodać kolejne (14 dni pełnej wersji Pro za darmo).');
      else showNotice('Limit planu Start', 'Plan Start obejmuje do 2 spółek. Aby dodać kolejną, przejdź na plan Pro (Ustawienia → Plan i płatności).');
      return;
    }
    const path = `users/${user.uid}/companies/${co.id}`;
    await setDoc(doc(db, 'users', user.uid, 'companies', co.id), co).catch((err) => {
      handleFirestoreError(err, OperationType.CREATE, path);
    });
  };

  const deleteCompany = async (id: string) => {
    if (!user) return;
    const path = `users/${user.uid}/companies/${id}`;
    const co = companies.find((c) => c.id === id);
    if (co) {
      await setDoc(doc(db, 'users', user.uid, 'companies', id), {
        ...co,
        deleted: true,
        isDeleted: true,
      }).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, path);
      });
    }
  };

  const addDocumentToCompany = async (companyId: string, companyDoc: CompanyDocument) => {
    if (!user) return;
    const path = `users/${user.uid}/companies/${companyId}`;
    const co = companies.find((c) => c.id === companyId);
    if (co) {
      const updatedDocs = [companyDoc, ...co.documents];
      await setDoc(doc(db, 'users', user.uid, 'companies', companyId), {
        ...co,
        documents: updatedDocs,
      }).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, path);
      });
    }
  };

  // Handlers dla Spraw KPA
  const addNewCase = async (c: Case) => {
    if (!user) return;
    const path = `users/${user.uid}/cases/${c.id}`;
    await setDoc(doc(db, 'users', user.uid, 'cases', c.id), c).catch((err) => {
      handleFirestoreError(err, OperationType.CREATE, path);
    });
  };

  const deleteCase = async (id: string) => {
    if (!user) return;
    const path = `users/${user.uid}/cases/${id}`;
    const c = cases.find((item) => item.id === id);
    if (c) {
      await setDoc(doc(db, 'users', user.uid, 'cases', id), {
        ...c,
        deleted: true,
        isDeleted: true,
      }).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, path);
      });
    }
  };

  // Handlers dla Zdarzeń
  const addEventToCase = async (newEvent: TimelineEvent) => {
    if (!user) return;
    const eventPath = `users/${user.uid}/events/${newEvent.id}`;
    const casePath = `users/${user.uid}/cases/${newEvent.case_id}`;

    await setDoc(doc(db, 'users', user.uid, 'events', newEvent.id), newEvent).catch((err) => {
      handleFirestoreError(err, OperationType.CREATE, eventPath);
    });

    // Reaktywne przejścia statusów KPA na podstawie nowego kroku administracyjnego
    const c = cases.find((item) => item.id === newEvent.case_id);
    if (c) {
      let updatedStatus = c.status;
      if (newEvent.event_type === 'wezwanie') {
        updatedStatus = 'czeka na użytkownika';
      } else if (newEvent.event_type === 'uzupelnienie') {
        updatedStatus = 'czeka na urząd';
      } else if (newEvent.event_type === 'decyzja') {
        updatedStatus = 'czeka na użytkownika'; // Nie zamyka sprawy automatycznie
      } else if (newEvent.event_type === 'zakonczenie') {
        updatedStatus = 'zakończona';
      } else if (newEvent.event_type === 'zwloka_art36') {
        updatedStatus = 'urząd się spóźnia';
      }

      await setDoc(doc(db, 'users', user.uid, 'cases', c.id), {
        ...c,
        status: updatedStatus,
      }).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, casePath);
      });
    }
  };

  const updateEventInCase = async (updatedEvent: TimelineEvent) => {
    if (!user) return;
    const eventPath = `users/${user.uid}/events/${updatedEvent.id}`;
    const casePath = `users/${user.uid}/cases/${updatedEvent.case_id}`;

    await setDoc(doc(db, 'users', user.uid, 'events', updatedEvent.id), updatedEvent).catch((err) => {
      handleFirestoreError(err, OperationType.UPDATE, eventPath);
    });

    const c = cases.find((item) => item.id === updatedEvent.case_id);
    if (c) {
      let updatedStatus = c.status;
      if (updatedEvent.event_type === 'wezwanie') {
        updatedStatus = 'czeka na użytkownika';
      } else if (updatedEvent.event_type === 'uzupelnienie') {
        updatedStatus = 'czeka na urząd';
      } else if (updatedEvent.event_type === 'decyzja') {
        updatedStatus = 'czeka na użytkownika';
      } else if (updatedEvent.event_type === 'zakonczenie') {
        updatedStatus = 'zakończona';
      } else if (updatedEvent.event_type === 'zwloka_art36') {
        updatedStatus = 'urząd się spóźnia';
      }

      await setDoc(doc(db, 'users', user.uid, 'cases', c.id), {
        ...c,
        status: updatedStatus,
      }).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, casePath);
      });
    }
  };

  const updateCase = async (updatedCase: Case) => {
    if (!user) return;
    const path = `users/${user.uid}/cases/${updatedCase.id}`;
    await setDoc(doc(db, 'users', user.uid, 'cases', updatedCase.id), updatedCase).catch((err) => {
      handleFirestoreError(err, OperationType.UPDATE, path);
    });
  };

  // Handlers dla Uchwał
  const addNewResolution = async (res: Resolution) => {
    if (!user) return;
    const path = `users/${user.uid}/resolutions/${res.id}`;
    await setDoc(doc(db, 'users', user.uid, 'resolutions', res.id), res).catch((err) => {
      handleFirestoreError(err, OperationType.CREATE, path);
    });
  };

  const changeResolutionStatus = async (id: string, s: ResolutionStatus) => {
    if (!user) return;
    const path = `users/${user.uid}/resolutions/${id}`;
    const r = resolutions.find((item) => item.id === id);
    if (r) {
      await setDoc(doc(db, 'users', user.uid, 'resolutions', id), {
        ...r,
        status: s,
        sign_date: s === 'przyjęta' ? testDateStr : undefined,
      }).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, path);
      });
    }
  };

  // Handlers dla Zgromadzeń
  const addNewMeeting = async (meet: Meeting) => {
    if (!user) return;
    const path = `users/${user.uid}/meetings/${meet.id}`;
    await setDoc(doc(db, 'users', user.uid, 'meetings', meet.id), meet).catch((err) => {
      handleFirestoreError(err, OperationType.CREATE, path);
    });
  };

  const changeMeetingStatus = async (id: string, s: MeetingStatus, minutes?: string) => {
    if (!user) return;
    const path = `users/${user.uid}/meetings/${id}`;
    const m = meetings.find((item) => item.id === id);
    if (m) {
      await setDoc(doc(db, 'users', user.uid, 'meetings', id), {
        ...m,
        status: s,
        minutes: minutes || m.minutes,
      }).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, path);
      });
    }
  };

  // Handlers dla Pełnomocnictw
  const addNewPoa = async (poa: PowerOfAttorney) => {
    if (!user) return;
    const path = `users/${user.uid}/poas/${poa.id}`;
    await setDoc(doc(db, 'users', user.uid, 'poas', poa.id), poa).catch((err) => {
      handleFirestoreError(err, OperationType.CREATE, path);
    });
  };

  // Handlers dla Obowiązków
  const addNewDuty = async (du: CyclicalDuty) => {
    if (!user) return;
    const path = `users/${user.uid}/duties/${du.id}`;
    await setDoc(doc(db, 'users', user.uid, 'duties', du.id), du).catch((err) => {
      handleFirestoreError(err, OperationType.CREATE, path);
    });
  };

  const completeDuty = async (id: string) => {
    if (!user) return;
    const path = `users/${user.uid}/duties/${id}`;
    const d = duties.find((item) => item.id === id);
    if (d) {
      await setDoc(doc(db, 'users', user.uid, 'duties', id), {
        ...d,
        status: 'Zrobione' as const,
      }).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, path);
      });
    }
  };

  // Oczekiwanie na inicjalizację uwierzytelnienia
  if (authChecking) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-[#0A0A0A]' : 'bg-slate-50'}`}>
        <div className="flex flex-col items-center gap-3">
          <Loader2 className={`w-8 h-8 animate-spin ${isDarkMode ? 'text-amber-500' : 'text-indigo-650'}`} />
          <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest font-mono">Firmoskop SECURE LINKING...</span>
        </div>
      </div>
    );
  }

  // Wymóg logowania
  // Audyt 16.12: dokumenty prawne pod stałymi adresami — dostępne zawsze, także bez logowania
  const legalDoc = legalDocFromPath(window.location.pathname);
  if (legalDoc) {
    return <LegalPage doc={legalDoc} isDarkMode={isDarkMode} />;
  }

  if (!user) {
    if (publicView === 'landing') {
      return <Landing isDarkMode={isDarkMode} onLogin={() => setPublicView('login')} onRegister={() => setPublicView('register')} />;
    }
    return (
      <>
        <button
          type="button"
          onClick={() => setPublicView('landing')}
          className={'fixed top-3 left-3 z-50 rounded-lg px-3 py-2 text-sm font-medium ' + (isDarkMode ? 'text-slate-300 hover:bg-white/10' : 'text-slate-700 hover:bg-black/5')}
        >
          ← Strona główna
        </button>
        <Login key={publicView} isDarkMode={isDarkMode} initialRegister={publicView === 'register'} />
      </>
    );
  }

  // S13: drugi składnik — klucz sprzętowy (YubiKey), jeśli włączony na tym urządzeniu
  if (!secondFactorOk && isSecondFactorRequired(user.uid) && !isSessionVerified(user.uid)) {
    return (
      <SecurityKeyGate
        uid={user.uid}
        isDarkMode={isDarkMode}
        onVerified={() => setSecondFactorOk(true)}
        onSignOut={() => {
          clearAllSessions();
          if (isLocalMode()) {
            setStorageMode('cloud');
            window.location.reload();
          } else {
            signOut(auth);
          }
        }}
      />
    );
  }

  // Animacja oczekiwania na załadowanie danych (lub seeding) przy pierwszym wejściu
  if (dataLoading && companies.length === 0) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-[#0A0A0A]' : 'bg-slate-50'}`}>
        <div className="flex flex-col items-center gap-3">
          <Loader2 className={`w-8 h-8 animate-spin ${isDarkMode ? 'text-amber-500' : 'text-indigo-650'}`} />
          <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest font-mono text-center px-6">
            Zasiewanie i synchronizacja bazy Cloud Firestore...
          </span>
        </div>
      </div>
    );
  }

  const activeCompanies = companies.filter((c) => !c.deleted && !c.isDeleted);
  const nonDeletedCases = cases.filter((c) => !c.deleted && !c.isDeleted);

  return (
    <div
      className={`min-h-screen lg:flex font-sans ${
        isDarkMode ? 'bg-[#0A0A0A] text-slate-200 dark' : 'bg-slate-50 text-slate-900 light'
      }`}
    >
      {/* M1: półprzezroczysta nakładka na mobile (zamyka menu po kliknięciu w tło) */}
      {isMobileNavOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsMobileNavOpen(false)}
        />
      )}

      {/* Sidebar / Menu */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setIsMobileNavOpen(false); // M1: po wyborze pozycji zamknij menu na mobile
        }}
        currentRole={currentRole}
        setCurrentRole={setCurrentRole}
        testDateStr={testDateStr}
        setTestDateStr={setTestDateStr}
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
        isMobileNavOpen={isMobileNavOpen}
        plan={planState.plan}
      />

      {/* Main Sandbox Container */}
      <main className="flex-1 lg:h-screen lg:overflow-y-auto">
        {/* M1: górny pasek mobilny z hamburgerem (ukryty na desktopie) */}
        <header
          className={`lg:hidden sticky top-0 z-30 flex items-center gap-3 px-4 py-3 border-b ${
            isDarkMode ? 'bg-[#111111] border-white/10' : 'bg-[#f3f4f6] border-slate-200'
          }`}
        >
          <button
            type="button"
            aria-label="Otwórz menu"
            onClick={() => setIsMobileNavOpen(true)}
            className={`p-2 rounded-lg ${
              isDarkMode ? 'text-slate-200 hover:bg-white/10' : 'text-slate-700 hover:bg-black/5'
            }`}
          >
            <Menu className="w-6 h-6" />
          </button>
          <span className={`font-bold tracking-tight ${isDarkMode ? 'text-white' : 'text-[#111827]'}`}>
            Firmo<span className="text-amber-500">skop</span>
          </span>
        </header>

        <div
          className="max-w-7xl mx-auto space-y-6 p-4 sm:p-6 lg:p-10"
          onClickCapture={(e) => guardReadOnlyClick(e, currentRole, activeTab)}
        >
          {/* Okno komunikatów aplikacji (zamiast systemowego alert) */}
          <NoticeHost isDarkMode={isDarkMode} />
          <LegalHost isDarkMode={isDarkMode} />
          {tourAt !== null && (
            <AppTour key={tourAt} isDarkMode={isDarkMode} startAt={tourAt} activeTab={activeTab} setActiveTab={setActiveTab} onClose={() => setTourAt(null)} />
          )}

          {/* S5: baner trybu podglądu dla roli bez prawa edycji */}
          <RoleAccessBanner role={currentRole} module={activeTab} isDarkMode={isDarkMode} />

          {/* S16: okres próbny i blokada modułów spoza planu */}
          <TrialBanner planState={planState} isDarkMode={isDarkMode} onOpenPlans={openPlans} />
          {planLock && (
            <PlanLockScreen reason={planLock} moduleId={activeTab} isDarkMode={isDarkMode} user={isLocalMode() ? null : user} isLocal={isLocalMode()} onOpenPlans={openPlans} />
          )}
          
          {activeTab === 'dashboard' && (
            <>
              {/* K1: przewodnik dla nowego klienta */}
              {guideOpen && (
                <GettingStarted
                  isDarkMode={isDarkMode}
                  uid={user.uid}
                  isLocal={isLocalMode()}
                  companiesCount={activeCompanies.length}
                  casesCount={nonDeletedCases.length}
                  setActiveTab={setActiveTab}
                  onClose={() => { setGuideDone(user.uid, true); setGuideOpen(false); }}
                  onStartTour={(i) => setTourAt(i)}
                />
              )}
              <WelcomeCard isDarkMode={isDarkMode} />
              <Dashboard
                companies={activeCompanies}
                cases={nonDeletedCases}
                duties={duties}
                testDateStr={testDateStr}
                currentRole={currentRole}
                setActiveTab={setActiveTab}
                setSelectedCaseId={setSelectedCaseId}
                setSelectedCompanyId={setSelectedCompanyId}
                isDarkMode={isDarkMode}
                completeDuty={completeDuty}
              />
            </>
          )}

          {activeTab === 'companies' && !planLock && (
            <CompanyManager
              companies={activeCompanies}
              selectedCompanyId={selectedCompanyId}
              setSelectedCompanyId={setSelectedCompanyId}
              addNewCompany={addNewCompany}
              deleteCompany={deleteCompany}
              isDarkMode={isDarkMode}
              addDocumentToCompany={addDocumentToCompany}
            />
          )}

          {activeTab === 'cases' && !planLock && (
            <CaseManager
              companies={activeCompanies}
              cases={nonDeletedCases}
              events={events}
              selectedCaseId={selectedCaseId}
              setSelectedCaseId={setSelectedCaseId}
              addNewCase={addNewCase}
              deleteCase={deleteCase}
              addEventToCase={addEventToCase}
              updateEventInCase={updateEventInCase}
              updateCase={updateCase}
              testDateStr={testDateStr}
              isDarkMode={isDarkMode}
              setActiveTab={setActiveTab}
            />
          )}

          {activeTab === 'corpgov' && !planLock && (
            <CorporateGov
              companies={activeCompanies}
              resolutions={resolutions}
              meetings={meetings}
              poas={poas}
              duties={duties}
              addNewResolution={addNewResolution}
              addNewMeeting={addNewMeeting}
              addNewPoa={addNewPoa}
              addNewDuty={addNewDuty}
              changeResolutionStatus={changeResolutionStatus}
              changeMeetingStatus={changeMeetingStatus}
              testDateStr={testDateStr}
              isDarkMode={isDarkMode}
              completeDuty={completeDuty}
            />
          )}

          {activeTab === 'calendar' && !planLock && (
            <CalendarView
              companies={activeCompanies}
              cases={nonDeletedCases}
              meetings={meetings}
              duties={duties}
              testDateStr={testDateStr}
              isDarkMode={isDarkMode}
            />
          )}

          {activeTab === 'templates' && !planLock && (
            <TemplatesView
              isDarkMode={isDarkMode}
              companies={activeCompanies}
              cases={nonDeletedCases}
              testDateStr={testDateStr}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              isDarkMode={isDarkMode}
              setIsDarkMode={setIsDarkMode}
              companies={activeCompanies}
              cases={nonDeletedCases}
              currentRole={currentRole}
              onShowGuide={() => { setGuideDone(user.uid, false); setGuideOpen(true); setActiveTab('dashboard'); }}
            />
          )}

          {/* S16: plan i płatności */}
          {activeTab === 'settings' && (
            <PlanSettings planState={planState} user={isLocalMode() ? null : user} isLocal={isLocalMode()} isDarkMode={isDarkMode} />
          )}

          {/* S9: dokumenty i skany — OCR, folder context, kody QR */}
          {activeTab === 'documents' && !planLock && (
            <DocumentsView isDarkMode={isDarkMode} companies={activeCompanies} />
          )}

          {/* S11: ubezpieczenia i przeglądy */}
          {activeTab === 'compliance' && !planLock && (
            <ComplianceView isDarkMode={isDarkMode} companies={activeCompanies} testDateStr={testDateStr} saveCompany={addNewCompany} />
          )}

          {/* S12: e-notariusz */}
          {activeTab === 'notary' && !planLock && (
            <NotaryView isDarkMode={isDarkMode} companies={activeCompanies} testDateStr={testDateStr} saveCompany={addNewCompany} />
          )}

          {/* S14: podpis i e-Doręczenia */}
          {activeTab === 'signing' && !planLock && (
            <SigningView isDarkMode={isDarkMode} cases={nonDeletedCases} />
          )}

          {/* S5: macierz ról i uprawnień w Ustawieniach */}
          {activeTab === 'settings' && (
            <RolesMatrix currentRole={currentRole} isDarkMode={isDarkMode} />
          )}

          {/* S13: klucz sprzętowy jako drugi składnik logowania */}
          {activeTab === 'settings' && user && (
            <SecurityKeySettings uid={user.uid} userLabel={user.email || 'Tryb lokalny'} isDarkMode={isDarkMode} />
          )}

          {/* S8: instalacja aplikacji, tryb offline i kopia danych */}
          {activeTab === 'settings' && (
            <DeviceAndPrivacy
              isDarkMode={isDarkMode}
              uid={user ? user.uid : ''}
              data={{ companies, cases, events, resolutions, meetings, powersOfAttorney: poas, duties }}
            />
          )}

        </div>
      </main>
    </div>
  );
}
