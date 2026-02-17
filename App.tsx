
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { parseElectionData, parseSheet2Data } from './data';
import { Candidate, SeatSummary } from './types';
import { PARTY_COLORS, DEFAULT_COLOR, TRANSLATIONS } from './constants';
import { StatsCard } from './components/StatsCard';
import { PartyCharts } from './components/PartyCharts';

type LangCode = 'en' | 'hi';
type YearType = '2026' | '2017';

const App: React.FC = () => {
  const [selectedYear, setSelectedYear] = useState<YearType>('2026');
  const [lang, setLang] = useState<LangCode>('hi');
  const [selectedWard, setSelectedWard] = useState<string>(''); 
  const [selectedSeat, setSelectedSeat] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    const observerOptions = {
      threshold: 0.1,
      rootMargin: "0px 0px -50px 0px"
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('reveal-visible');
          observer.unobserve(entry.target);
        }
      });
    }, observerOptions);

    const revealElements = document.querySelectorAll('.reveal-hidden');
    revealElements.forEach(el => observer.observe(el));

    return () => observer.disconnect();
  }, [selectedYear, selectedWard, searchQuery]);

  const allData = useMemo(() => parseElectionData(selectedYear), [selectedYear]);
  const sheet2Data = useMemo(() => parseSheet2Data(selectedYear), [selectedYear]);

  const toggleLang = () => setLang(prev => prev === 'en' ? 'hi' : 'en');

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setSelectedWard('');
    setSelectedSeat('All');
    setSearchQuery('');
  }, [selectedYear]);

  const partyStats = useMemo(() => {
    const wardPartyVotes: Record<string, Record<string, number>> = {};
    const wardSeatCount: Record<string, Set<string>> = {};
    const partySeatsWon: Record<string, number> = {};
    const uniqueWardSeatWinners = new Set<string>();

    allData.forEach(c => {
      const party = c.party === 'NOTA' || !c.party ? 'Independent' : c.party;
      const seatKey = `${c.ward}-${c.seat}`;
      
      if (c.status === 'WINNER' && !uniqueWardSeatWinners.has(seatKey)) {
        partySeatsWon[party] = (partySeatsWon[party] || 0) + 1;
        uniqueWardSeatWinners.add(seatKey);
      }
      
      if (!wardSeatCount[c.ward]) wardSeatCount[c.ward] = new Set();
      wardSeatCount[c.ward].add(c.seat);
      
      if (!wardPartyVotes[c.ward]) wardPartyVotes[c.ward] = {};
      wardPartyVotes[c.ward][party] = (wardPartyVotes[c.ward][party] || 0) + (typeof c.votes === 'number' ? c.votes : 0);
    });

    const finalPartyVotes: Record<string, number> = {};
    Object.keys(wardPartyVotes).forEach(ward => {
      const numSeatsInWard = wardSeatCount[ward].size || 1;
      Object.entries(wardPartyVotes[ward]).forEach(([party, rawVotes]) => {
        finalPartyVotes[party] = (finalPartyVotes[party] || 0) + (rawVotes / numSeatsInWard);
      });
    });

    const parties = Array.from(new Set([...Object.keys(finalPartyVotes), ...Object.keys(partySeatsWon)]));
    return parties.map(party => ({
      party,
      seatsWon: partySeatsWon[party] || 0,
      totalVotes: Math.round(finalPartyVotes[party] || 0),
      color: PARTY_COLORS[party] || DEFAULT_COLOR
    }));
  }, [allData]);

  const winningPartyStats = useMemo(() => {
    return partyStats
      .filter(p => p.seatsWon > 0 && p.party !== 'Independent' && p.party !== 'NOTA' && p.party !== 'अपक्ष')
      .sort((a, b) => b.seatsWon - a.seatsWon);
  }, [partyStats]);

  const totalWards = useMemo(() => new Set(allData.map(c => c.ward)).size, [allData]);
  const totalSeats = useMemo(() => new Set(allData.map(c => `${c.ward}-${c.seat}`)).size, [allData]);
  const totalCandidates = useMemo(() => allData.filter(c => c.party !== 'NOTA').length, [allData]);
  
  const totalVotes = useMemo(() => {
    const wardSeatTotals: Record<string, Record<string, number>> = {};
    allData.forEach(c => {
      if (!wardSeatTotals[c.ward]) wardSeatTotals[c.ward] = {};
      if (!wardSeatTotals[c.ward][c.seat]) wardSeatTotals[c.ward][c.seat] = 0;
      wardSeatTotals[c.ward][c.seat] += (typeof c.votes === 'number' ? c.votes : 0);
    });
    let grandTotal = 0;
    Object.keys(wardSeatTotals).forEach(ward => {
      const seats = Object.keys(wardSeatTotals[ward]);
      if (seats.length > 0) grandTotal += wardSeatTotals[ward][seats[0]];
    });
    return grandTotal;
  }, [allData]);

  const wardsList = useMemo(() => Array.from(new Set(allData.map(c => c.ward))).sort(), [allData]);
  
  const availableSeats = useMemo(() => {
    if (selectedWard === '' || selectedWard === 'All') return ['All'];
    const seats = Array.from(new Set(allData.filter(c => c.ward === selectedWard).map(c => c.seat))).sort();
    return ['All', ...seats];
  }, [allData, selectedWard]);

  const sheet2Map = useMemo(() => {
    const map: Record<string, SeatSummary> = {};
    sheet2Data.forEach(s => { map[`${s.ward}-${s.seat}`] = s; });
    return map;
  }, [sheet2Data]);

  const filteredCandidates = useMemo(() => {
    if (selectedWard === '' && searchQuery === '') return [];
    return allData.filter(c => {
      const matchesWard = selectedWard === '' || selectedWard === 'All' || c.ward === selectedWard;
      const matchesSeat = selectedSeat === 'All' || c.seat === selectedSeat;
      const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           c.party.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesWard && matchesSeat && matchesSearch;
    });
  }, [allData, selectedWard, selectedSeat, searchQuery]);

  const suggestions = useMemo(() => {
    if (!searchQuery || searchQuery.length < 2) return [];
    const query = searchQuery.toLowerCase();
    const names = allData.map(c => c.name);
    const parties = allData.map(c => c.party);
    const combined = Array.from(new Set([...names, ...parties]));
    return combined.filter(item => item.toLowerCase().includes(query)).slice(0, 8);
  }, [allData, searchQuery]);

  const groupedResults = useMemo(() => {
    const groups: Record<string, Record<string, Candidate[]>> = {};
    filteredCandidates.forEach(c => {
      if (!groups[c.ward]) groups[c.ward] = {};
      if (!groups[c.ward][c.seat]) groups[c.ward][c.seat] = [];
      groups[c.ward][c.seat].push(c);
    });
    return groups;
  }, [filteredCandidates]);

  return (
    <div className="min-h-screen pb-16 md:pb-32 text-black antialiased overflow-x-hidden selection:bg-maroon-800 selection:text-white">
      {/* Voter Portal Header */}
      <header className="bg-white/95 backdrop-blur-3xl border-b border-black/5 px-4 md:px-12 lg:px-20 py-4 sticky top-0 z-[100] shadow-md animate-fade-in">
        <div className="max-w-[2400px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 md:gap-4 group cursor-pointer">
            <div className="w-10 h-10 md:w-12 md:h-12 bg-maroon-800 rounded-xl flex items-center justify-center text-white shadow-xl transition-all group-hover:scale-105 group-hover:rotate-3">
              <svg className="w-6 h-6 md:w-7 md:h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-black text-black leading-none tracking-tight uppercase">{t.title}</h1>
              <p className="text-[10px] md:text-xs font-bold text-black/40 uppercase tracking-[0.2em] mt-1.5">{t.subtitle}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 md:gap-4">
             <div className="hidden sm:flex items-center bg-black/5 rounded-2xl p-1.5 shadow-inner">
                {['2026', '2017'].map(yr => (
                  <button 
                    key={yr}
                    onClick={() => setSelectedYear(yr as YearType)}
                    className={`px-5 py-2 rounded-xl text-xs font-black transition-all ${selectedYear === yr ? 'bg-white text-maroon-800 shadow-lg scale-105' : 'text-black/40 hover:text-black'}`}
                  >
                    {yr}
                  </button>
                ))}
             </div>
             <button onClick={toggleLang} className="flex items-center gap-2.5 px-5 py-2.5 bg-black text-white rounded-xl md:rounded-2xl font-black text-xs md:text-sm hover:bg-maroon-800 transition-all shadow-xl active:scale-95">
                <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" /></svg>
                <span className="hidden xs:inline">{t.language}</span>
             </button>
          </div>
        </div>
      </header>

      <main className="max-w-[2400px] mx-auto px-4 md:px-12 pt-8 md:pt-14 space-y-16 md:space-y-24">
        
        {/* Statistics Hero Section */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-10 reveal-hidden">
          {[
            { label: t.totalWards, val: totalWards, icon: <svg className="w-6 h-6 md:w-9 md:h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5"/></svg> },
            { label: t.totalSeats, val: totalSeats, icon: <svg className="w-6 h-6 md:w-9 md:h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg> },
            { label: t.candidates, val: totalCandidates, icon: <svg className="w-6 h-6 md:w-9 md:h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg> },
            { label: t.voterTurnout, val: totalVotes.toLocaleString(), icon: <svg className="w-6 h-6 md:w-9 md:h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/></svg> }
          ].map((s, i) => (
            <StatsCard key={i} label={s.label} value={s.val} colorClass="bg-white hover:bg-slate-50 border-black/5" icon={s.icon}/>
          ))}
        </section>

        {/* Citizen Services */}
        <section className="reveal-hidden">
          <div className="flex items-center gap-6 mb-10">
            <h2 className="text-lg md:text-2xl font-black text-black uppercase tracking-widest">{t.serviceTitle}</h2>
            <div className="h-1 flex-1 bg-black/5 rounded-full"></div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
            {[
              { label: t.findName, icon: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z", color: "bg-blue-600 shadow-blue-200" },
              { label: t.knowBooth, icon: "M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z", color: "bg-emerald-600 shadow-emerald-200" },
              { label: t.applyVoter, icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z", color: "bg-maroon-800 shadow-maroon-200" },
              { label: t.trackStatus, icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z", color: "bg-slate-800 shadow-slate-200" }
            ].map((serv, i) => (
              <a 
                key={i} 
                href="https://voters.eci.gov.in/" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="group cursor-pointer block"
              >
                <div className="bg-white p-6 md:p-8 rounded-[2rem] border border-black/5 shadow-md transition-all flex flex-col items-center text-center gap-4 group-hover:-translate-y-1 h-full">
                  <div className={`w-12 h-12 md:w-16 md:h-16 rounded-2xl flex items-center justify-center text-white transition-all group-hover:rotate-6 ${serv.color}`}>
                    <svg className="w-6 h-6 md:w-8 md:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d={serv.icon} /></svg>
                  </div>
                  <span className="text-sm md:text-lg font-black uppercase text-black tracking-tight">{serv.label}</span>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* Global Live Tally Search */}
        <section className="reveal-hidden relative z-50">
          <div className="max-w-5xl mx-auto" ref={searchContainerRef}>
            <div className="relative group">
              <input
                type="text"
                placeholder={t.searchPlaceholder}
                className="w-full pl-12 md:pl-16 pr-8 py-4 md:py-6 bg-white border-2 border-black/5 rounded-2xl md:rounded-[2rem] focus:ring-8 focus:ring-maroon-800/5 focus:border-maroon-800 transition-all outline-none text-lg md:text-2xl font-black shadow-lg placeholder-black/15 text-black"
                value={searchQuery}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
              />
              <svg className="w-6 h-6 md:w-8 md:h-8 text-black/10 absolute left-4 md:left-6 top-1/2 -translate-y-1/2 group-focus-within:text-maroon-800 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-3 bg-white rounded-2xl shadow-2xl border border-black/5 overflow-hidden animate-pop-in z-50">
                  {suggestions.map((item, idx) => (
                    <button key={idx} className="w-full text-left px-8 py-4 hover:bg-maroon-50 transition-all flex items-center gap-4 border-b border-black/5 last:border-0 group/item"
                      onClick={() => { setSearchQuery(item); setShowSuggestions(false); }}>
                      <div className="w-1.5 h-1.5 rounded-full bg-maroon-800 opacity-0 group-hover/item:opacity-100 transition-opacity"></div>
                      <span className="text-base md:text-xl font-black text-black group-hover/item:text-maroon-800">{item}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Live Seat Tally Cards */}
        <section className="space-y-8 reveal-hidden">
          <div className="flex items-center gap-6">
            <h2 className="text-lg md:text-2xl font-black text-black uppercase tracking-tighter whitespace-nowrap">{t.seatDistribution}</h2>
            <div className="h-1 flex-1 bg-black/5 rounded-full"></div>
          </div>
          <div className="flex flex-wrap gap-4 md:gap-6 w-full">
            {winningPartyStats.map((stat) => (
              <div 
                key={stat.party} 
                className="flex-1 min-w-[140px] group relative overflow-hidden p-6 rounded-3xl text-white shadow-lg transition-all hover:scale-105 cursor-default" 
                style={{ backgroundColor: stat.color }}
              >
                <h4 className="text-[10px] font-black uppercase opacity-70 mb-2 tracking-widest truncate">{stat.party}</h4>
                <div className="flex items-end justify-between relative z-10">
                  <h2 className="text-3xl md:text-4xl font-black tabular-nums tracking-tighter leading-none">{stat.seatsWon}</h2>
                  <p className="text-[10px] font-black opacity-50 uppercase pb-1">{t.seatsLabel}</p>
                </div>
                <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform"></div>
              </div>
            ))}
          </div>
        </section>

        {/* Charts Hub */}
        <section className="reveal-hidden">
          <PartyCharts partyStats={partyStats} labels={t} />
        </section>

        {/* Election Results Hub - Refined Professional Layout */}
        <section id="results-hub" className="bg-white p-6 md:p-10 rounded-[2.5rem] shadow-xl border border-black/5 space-y-10 reveal-hidden">
          
          {/* Section Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-8 border-b-2 border-slate-50">
            <div className="space-y-4">
              <h2 className="text-3xl md:text-5xl font-black text-slate-900 tracking-tightest leading-none uppercase">{t.seatDetails}</h2>
              <div className="flex flex-wrap gap-2">
                 <span className="px-3 py-1 bg-slate-900 text-white text-[10px] font-black rounded-lg uppercase tracking-widest">OFFICIAL TALLY {selectedYear}</span>
                 <span className="px-3 py-1 bg-emerald-500 text-white text-[10px] font-black rounded-lg uppercase tracking-widest animate-pulse">LIVE UPDATES</span>
              </div>
            </div>
            
            {/* Filter Controls */}
            <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
              <div className="sm:w-64">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-2 block">{t.selectWard}</span>
                <select
                  className="w-full px-5 py-3.5 bg-slate-50 border-2 border-slate-100 rounded-xl focus:ring-4 focus:ring-slate-900/5 focus:border-slate-900 outline-none text-sm md:text-base font-black transition-all appearance-none cursor-pointer"
                  value={selectedWard}
                  onChange={(e) => { setSelectedWard(e.target.value); setSelectedSeat('All'); }}
                >
                  <option value="">{t.selectWard}</option>
                  <option value="All">{t.allWards}</option>
                  {wardsList.map(w => <option key={w} value={w}>{w}</option>)}
                </select>
              </div>

              <div className="flex-1">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-2 block">{t.selectSeat}</span>
                <div className="flex flex-wrap gap-2">
                  {availableSeats.map(s => (
                    <button
                      key={s}
                      disabled={selectedWard === ''}
                      onClick={() => setSelectedSeat(s)}
                      className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all border-2 ${
                        selectedSeat === s 
                          ? 'bg-slate-900 border-slate-900 text-white shadow-lg' 
                          : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {s === 'All' ? t.allSeats : `Seat ${s}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Results Grid */}
          <div className="min-h-[400px]">
            {(selectedWard !== '' || searchQuery !== '') ? (
              Object.entries(groupedResults).length > 0 ? (
                <div className="space-y-12">
                  {Object.entries(groupedResults).map(([wardName, seats]) => (
                    <div key={wardName} className="space-y-8">
                      <div className="flex items-center gap-4">
                        <h3 className="text-lg md:text-xl font-black text-white bg-slate-900 px-5 py-2 rounded-xl uppercase tracking-tighter shadow-md">{wardName}</h3>
                        <div className="h-0.5 flex-1 bg-slate-100"></div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 md:gap-8">
                        {Object.entries(seats).flatMap(([seatLetter, candidates]) => {
                          const summary = sheet2Map[`${wardName}-${seatLetter}`];
                          const totalSeatVotes = candidates.reduce((sum, c) => sum + (Number(c.votes) || 0), 0);
                          const winner = candidates.find(c => c.status === 'WINNER');

                          return candidates
                            .sort((a, b) => (Number(b.votes) || 0) - (Number(a.votes) || 0))
                            .map((candidate, idx) => {
                              const voteCount = Number(candidate.votes) || 0;
                              const isWinner = candidate.status === 'WINNER';
                              const partyColor = PARTY_COLORS[candidate.party] || DEFAULT_COLOR;
                              
                              // Margin Calculation Logic
                              let margin = 0;
                              let marginColor = "text-slate-400";
                              if (winner) {
                                if (isWinner) {
                                  margin = summary && summary.margin !== 'NA' ? Number(summary.margin) : 0;
                                  marginColor = "text-emerald-600";
                                } else {
                                  margin = voteCount - (Number(winner.votes) || 0);
                                  marginColor = "text-rose-600";
                                }
                              }

                              return (
                                <div key={`${seatLetter}-${idx}`} className={`bg-white rounded-2xl overflow-hidden relative shadow-sm transition-all duration-300 hover:shadow-xl border-l-[6px] group ${isWinner ? 'border-emerald-500' : 'border-slate-200'}`} style={{ borderLeftColor: isWinner ? '#28A745' : partyColor }}>
                                  
                                  {isWinner && (
                                    <div className="absolute top-4 right-4 bg-emerald-500 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-md">
                                      Leading
                                    </div>
                                  )}
                                  
                                  <div className="p-6 md:p-8 space-y-4">
                                    <div className="flex items-start gap-5">
                                      <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-slate-50 flex items-center justify-center text-slate-200 border border-slate-100 shrink-0 overflow-hidden shadow-inner">
                                        <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <h3 className="text-lg md:text-xl font-black text-slate-900 leading-tight whitespace-normal break-words">
                                          {candidate.name.replace(/Binvirodh\s*/i, '').replace(/[()]/g, '').trim()}
                                        </h3>
                                        <p className="text-[11px] font-black text-slate-400 uppercase mt-1 tracking-widest">{candidate.party || t.independent}</p>
                                        <div className="flex gap-1.5 mt-3">
                                           <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[9px] font-black rounded uppercase">Ward {wardName.split('-')[1]?.trim()}</span>
                                           <span className="px-2 py-0.5 bg-slate-900 text-white text-[9px] font-black rounded uppercase">Seat {seatLetter}</span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="bg-slate-50/80 px-6 py-4 md:px-8 md:py-5 flex items-center justify-between border-t border-slate-100">
                                    <div>
                                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">Total Votes</span>
                                      <strong className="text-xl md:text-2xl font-black text-slate-800 tabular-nums">
                                        {voteCount.toLocaleString()}
                                      </strong>
                                    </div>
                                    <div className="text-right">
                                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">Margin</span>
                                      <strong className={`text-base md:text-lg font-black tabular-nums ${marginColor}`}>
                                        {margin > 0 ? `+${margin.toLocaleString()}` : margin.toLocaleString()}
                                      </strong>
                                    </div>
                                  </div>
                                </div>
                              );
                            });
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-24 text-center flex flex-col items-center gap-4">
                  <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
                    <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  </div>
                  <h3 className="text-xl font-black text-slate-300 uppercase tracking-tighter">No Results Found</h3>
                </div>
              )
            ) : (
              <div className="py-24 md:py-40 text-center flex flex-col items-center gap-10 max-w-4xl mx-auto">
                <div className="w-32 h-32 md:w-48 md:h-48 bg-slate-50 rounded-3xl flex items-center justify-center text-slate-200 border-2 border-slate-100 shadow-inner">
                  <svg className="w-16 h-16 md:w-24 md:h-24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                </div>
                <div>
                  <h3 className="text-2xl md:text-4xl font-black text-slate-900 tracking-tight leading-tight uppercase">
                    Select a Ward to View Detailed Results
                  </h3>
                  <p className="text-slate-400 text-sm md:text-lg font-bold mt-4 px-12">
                    Please use the filters above to browse real-time election tallies and candidate performance metrics.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

      </main>

      <footer className="mt-40 py-24 border-t border-slate-100 bg-white">
        <div className="max-w-[2400px] mx-auto px-12 text-center space-y-8">
          <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center text-white mx-auto font-black shadow-lg">V</div>
          <div>
            <h2 className="text-2xl font-black uppercase tracking-[0.4em] text-slate-900">{t.title}</h2>
            <p className="text-slate-400 font-bold text-sm uppercase tracking-widest mt-2">{t.subtitle}</p>
          </div>
          <p className="text-slate-300 text-[10px] font-black uppercase tracking-[0.3em]">
            &copy; 2026 • DESIGNED BY AMAN PRAJAPATI
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
