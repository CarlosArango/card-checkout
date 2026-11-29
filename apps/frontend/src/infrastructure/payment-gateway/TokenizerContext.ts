import { createContext, useContext } from 'react';
import { makeTokenizer } from '.';
import type { TokenizeCard } from './tokenizer';

/** Page tests provide their own tokenizer; the app uses the one its build was configured with. */
export const TokenizerContext = createContext<TokenizeCard>(makeTokenizer(__PAYMENT__));

export const useTokenizeCard = (): TokenizeCard => useContext(TokenizerContext);
