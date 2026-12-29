// True while the proposal is being saved. Saving it twice at the same time would create two proposals.
export const useProposalSaving = () => useState('proposal-saving', () => false)
