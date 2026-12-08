export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Profile {
  id: string;
  username: string | null;
  email: string | null;
  total_points: number;
  hearts: number;
  is_admin: boolean | number;
  email_verified?: boolean | number;
  full_name?: string | null;
  age_group?: 'child' | 'teen' | 'adult' | null;
  country?: string | null;
  church_name?: string | null;
  newsletter_consent?: boolean | number;
  marketing_consent?: boolean | number;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'urgent';
  created_at: string;
}

export interface Game {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  cover_image_url: string | null;
  min_age: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  correct_answer: string;
  wrong_answers: string[];
  explanation: string | null;
  difficulty: Difficulty;
  verse_reference: string | null;
}

export interface Banner {
  id: string;
  title: string;
  image_url: string;
  link_url: string | null;
}

export interface Card {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  points_threshold: number;
  hearts_reward: number;
  unlocked_at?: string;
}
