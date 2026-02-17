
import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { PartyStats } from '../types';

interface PartyChartsProps {
  partyStats: PartyStats[];
  labels: any;
}

const getShortName = (name: string) => {
  const map: Record<string, string> = {
    // English
    'Bharatiya Janata Party': 'BJP',
    'Indian National Congress': 'INC',
    'NCP (Sharadchandra Pawar)': 'NCP (SP)',
    'Shiv Sena (UBT)': 'SS (UBT)',
    'Konark Vikas Aghadi': 'KVA',
    'Bhiwandi Vikas Aghadi': 'BVA',
    'Samajwadi Party': 'SP',
    'Independent': 'Ind.',
    'Vanchit Bahujan Aghadi': 'VBA',
    'Aam Aadmi Party': 'AAP',
    // Marathi
    'भारतीय जनता पार्टी': 'BJP',
    'भारतीय राष्ट्रीय काँग्रेस': 'INC',
    'नॅशनलिस्ट काँग्रेस पार्टी - शरदचंद्र पवार': 'NCP(SP)',
    'शिवसेना (उद्धव बाळासाहेब ठाकरे)': 'SS(UBT)',
    'कोर्णाक विकास आघाडी': 'KVA',
    'भिवंडी विकास आघाडी (एकता मंच)': 'BVA',
    'समाजवादी पार्टी': 'SP',
    'अपक्ष': 'अपक्ष',
    'शिवसेना': 'शिवसेना',
    'ऑल इंडिया मजलिस इत्तेहदूल मुस्लिमीन': 'AIMIM'
  };
  return map[name] || name;
};

export const PartyCharts: React.FC<PartyChartsProps> = ({ partyStats, labels }) => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const seatData = partyStats
    .filter(p => p.seatsWon > 0)
    .sort((a, b) => b.seatsWon - a.seatsWon);

  const voteData = partyStats
    .filter(p => p.totalVotes > 0)
    .sort((a, b) => b.totalVotes - a.totalVotes)
    .slice(0, 8);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-10">
      {/* Seat Distribution Pie Chart */}
      <div className="bg-white p-6 md:p-10 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-primary-100 relative overflow-hidden">
        <h3 className="text-xl md:text-2xl font-black mb-6 md:mb-10 text-black tracking-tight border-l-4 border-maroon-800 pl-4">{labels.seatDistribution}</h3>
        <div className="h-[550px] md:h-[700px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
              <Pie
                data={seatData}
                dataKey="seatsWon"
                nameKey="party"
                cx="50%"
                cy="42%"
                innerRadius={isMobile ? 55 : 90}
                outerRadius={isMobile ? 85 : 140}
                paddingAngle={4}
                stroke="none"
                labelLine={!isMobile}
                label={isMobile ? false : ({ party, seatsWon }: any) => {
                  return `${getShortName(party)}: ${seatsWon}`;
                }}
              >
                {seatData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                formatter={(value: any, name: any, props: any) => [`${value} ${labels.seatsLabel}`, props.payload.party]}
                contentStyle={{ 
                  borderRadius: '20px', 
                  border: 'none', 
                  backgroundColor: '#000', 
                  color: '#fff',
                  boxShadow: '0 20px 40px rgba(0,0,0,0.2)', 
                  padding: '12px 20px',
                  zIndex: 1000
                }}
                itemStyle={{ fontWeight: 900, fontSize: '14px', color: '#fff' }}
              />
              <Legend 
                verticalAlign="bottom" 
                align="center"
                layout="horizontal"
                iconType="circle"
                iconSize={10}
                wrapperStyle={{ 
                  paddingTop: '60px',
                  paddingBottom: '20px',
                  width: '100%',
                  fontSize: isMobile ? '11px' : '13px',
                  fontWeight: 800,
                  lineHeight: '22px'
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Vote Share Bar Chart */}
      <div className="bg-white p-6 md:p-10 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-primary-100 relative overflow-hidden">
        <h3 className="text-xl md:text-2xl font-black mb-6 md:mb-10 text-black tracking-tight border-l-4 border-maroon-800 pl-4">{labels.voteShare}</h3>
        <div className="h-[550px] md:h-[700px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
              data={voteData} 
              layout="vertical" 
              margin={{ left: isMobile ? 5 : 20, right: 40, top: 0, bottom: 20 }}
            >
              <XAxis type="number" hide />
              <YAxis 
                type="category" 
                dataKey="party" 
                width={isMobile ? 90 : 150} 
                tick={({ x, y, payload }) => (
                  <g transform={`translate(${x},${y})`}>
                    <text
                      x={-10}
                      y={0}
                      dy={4}
                      textAnchor="end"
                      fill="#000"
                      fontSize={isMobile ? 10 : 12}
                      fontWeight={900}
                    >
                      {getShortName(payload.value)}
                    </text>
                  </g>
                )}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip 
                cursor={{ fill: '#f8fafc', opacity: 0.5 }}
                formatter={(value: any, name: any, props: any) => [`${value.toLocaleString()} ${labels.votes}`, props.payload.party]}
                contentStyle={{ 
                  borderRadius: '20px', 
                  border: 'none', 
                  backgroundColor: '#000', 
                  color: '#fff',
                  boxShadow: '0 20px 40px rgba(0,0,0,0.2)', 
                  padding: '12px 20px',
                  zIndex: 1000
                }}
                itemStyle={{ fontWeight: 900, fontSize: '14px', color: '#fff' }}
              />
              <Bar dataKey="totalVotes" radius={[0, 15, 15, 0]} barSize={isMobile ? 20 : 30}>
                {voteData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
