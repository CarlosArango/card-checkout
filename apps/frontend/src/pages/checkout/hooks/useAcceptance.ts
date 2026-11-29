import { useState } from 'react';
import { useGetAcceptanceQuery } from '../api';

/** The documents to accept, and which of them the customer has accepted. */
export function useAcceptance() {
  const { data, isSuccess, isFetching, refetch } = useGetAcceptanceQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [terms, setTerms] = useState(false);
  const [personalData, setPersonalData] = useState(false);

  // A copy cached by an earlier visit is never shown: its tokens may have expired.
  const documents = isSuccess && !isFetching ? data : undefined;
  return {
    documents,
    isFetching,
    failed: !isFetching && !documents,
    reload: () => void refetch(),
    terms,
    setTerms,
    personalData,
    setPersonalData,
    accepted: Boolean(documents) && terms && personalData,
  };
}

export type Acceptance = ReturnType<typeof useAcceptance>;
