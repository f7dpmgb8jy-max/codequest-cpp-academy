import type { ReactNode } from 'react';
import type { Exercise } from '../../content/types';
import type { FeedbackKind } from '../../learning/feedback';

export interface Result {
  score: number;
  title: string;
  detail?: ReactNode;
  /** Typ av fel, om den går att avgöra (kodrättning och förutsägelser). */
  fb?: FeedbackKind;
}

export interface BodyProps {
  ex: Exercise;
  exam: boolean;
  submitted: boolean;
  solutionViewed: boolean;
  onResult: (r: Result, extra?: { error?: string }) => void;
  onCode: (code: string, error?: string) => void;
}

export type KindProps<T> = Omit<BodyProps, 'ex'> & { ex: T };
