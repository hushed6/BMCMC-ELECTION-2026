
export interface Candidate {
  ward: string;
  seat: string;
  srNo: string;
  name: string;
  party: string;
  votes: number | string;
  status: 'WINNER' | 'FAIL' | 'NOTA';
}

export interface SeatSummary {
  ward: string;
  seat: string;
  winnerName: string;
  winnerParty: string;
  winnerVotes: string;
  runnerUpName: string;
  runnerUpParty: string;
  runnerUpVotes: string;
  margin: string;
  totalCandidates: string;
}

export interface PartyStats {
  party: string;
  seatsWon: number;
  totalVotes: number;
  color: string;
}
