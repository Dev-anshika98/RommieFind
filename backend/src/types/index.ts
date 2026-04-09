import { Request } from 'express';
import { User } from '@prisma/client';

// Extend Express Request to include authenticated user
export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
  };
}

// AI Service Types
export interface MatchScore {
  overall: number;           // 0-100
  budgetCompatibility: number;
  lifestyleCompatibility: number;
  scheduleCompatibility: number;
  preferencesCompatibility: number;
  locationCompatibility: number;
  reasoning: string;
  highlights: string[];      // Key compatibility points
  concerns: string[];        // Potential issues
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ListingGenerationInput {
  propertyType: string;
  city: string;
  area: string;
  rent: number;
  deposit?: number;
  availableRooms: number;
  furnished: boolean;
  amenities: string[];
  preferredGender: string;
  rules: string[];
  moveInDate: string;
}

export interface SafetyAnalysis {
  safetyScore: number;       // 0-100
  trustLevel: 'HIGH' | 'MEDIUM' | 'LOW' | 'SUSPICIOUS';
  flags: string[];
  recommendations: string[];
  reasoning: string;
}

export interface ListingFilters {
  city?: string;
  area?: string;
  propertyType?: string;
  minRent?: number;
  maxRent?: number;
  preferredGender?: string;
  furnished?: boolean;
  amenities?: string[];
  availableFrom?: string;
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'rent' | 'views';
  sortOrder?: 'asc' | 'desc';
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
