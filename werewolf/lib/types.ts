// Enums
export type RoomStatus = 'lobby' | 'night' | 'day' | 'ended'
export type PlayerRole = 'werewolf' | 'doctor' | 'detective' | 'townsman'
export type GamePhase = 'night' | 'day'

// Database types
export interface Room {
  id: string
  room_name: string
  moderator_session_id: string
  status: RoomStatus
  current_day: number
  settings: {
    first_night_kill_enabled: boolean
    night_timer: number
    day_timer: number
  }
  created_at: string
}

export interface Player {
  id: string
  room_id: string
  session_id: string
  username: string | null
  role: PlayerRole | null
  is_ready: boolean
  is_alive: boolean
  is_moderator: boolean
  death_info: {
    cause: 'werewolf' | 'voted'
    day: number
  } | null
  created_at: string
}

export interface NightAction {
  id: string
  room_id: string
  day_number: number
  werewolf_targets: string[]
  doctor_target: string | null
  detective_target: string | null
  detective_result: string | null
  kill_result: string | null
  created_at: string
}

export interface Vote {
  id: string
  room_id: string
  day_number: number
  voter_id: string
  target_id: string | null
  created_at: string
}

export interface GameLog {
  id: string
  room_id: string
  day_number: number
  phase: GamePhase
  message: string
  metadata: Record<string, any> | null
  created_at: string
}

// Utility types for API requests/responses
export interface CreateRoomRequest {
  room_name: string
  session_id: string
}

export interface JoinRoomRequest {
  room_name: string
  session_id: string
  username: string
}

export interface UpdatePlayerRequest {
  player_id: string
  is_ready?: boolean
  username?: string
}

export interface NightActionRequest {
  room_id: string
  day_number: number
  action_type: 'werewolf' | 'doctor' | 'detective'
  target_id: string
}

export interface VoteRequest {
  room_id: string
  day_number: number
  voter_id: string
  target_id: string | null
}
