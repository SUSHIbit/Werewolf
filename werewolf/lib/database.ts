import { supabase } from './supabase'
import type { Room, Player, NightAction, Vote, GameLog } from './types'

// Room queries
export async function getRoomByName(roomName: string) {
  const { data, error } = await supabase
    .from('rooms')
    .select('*')
    .eq('room_name', roomName)
    .single()

  if (error) return null
  return data as Room
}

export async function createRoom(roomName: string, sessionId: string) {
  const { data, error } = await supabase
    .from('rooms')
    .insert({
      room_name: roomName,
      moderator_session_id: sessionId,
      status: 'lobby',
      current_day: 0
    })
    .select()
    .single()

  if (error) throw error
  return data as Room
}

export async function updateRoomStatus(roomId: string, status: string) {
  const { data, error } = await supabase
    .from('rooms')
    .update({ status })
    .eq('id', roomId)
    .select()
    .single()

  if (error) throw error
  return data as Room
}

// Player queries
export async function getPlayersByRoom(roomId: string) {
  const { data, error } = await supabase
    .from('players')
    .select('*')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data as Player[]
}

export async function getPlayerBySession(roomId: string, sessionId: string) {
  const { data, error } = await supabase
    .from('players')
    .select('*')
    .eq('room_id', roomId)
    .eq('session_id', sessionId)
    .single()

  if (error) return null
  return data as Player
}

export async function createPlayer(
  roomId: string,
  sessionId: string,
  username: string | null,
  isModerator: boolean
) {
  const { data, error } = await supabase
    .from('players')
    .insert({
      room_id: roomId,
      session_id: sessionId,
      username,
      is_moderator: isModerator
    })
    .select()
    .single()

  if (error) throw error
  return data as Player
}

export async function updatePlayer(playerId: string, updates: Partial<Player>) {
  const { data, error } = await supabase
    .from('players')
    .update(updates)
    .eq('id', playerId)
    .select()
    .single()

  if (error) throw error
  return data as Player
}

// Night action queries
export async function getNightAction(roomId: string, dayNumber: number) {
  const { data, error } = await supabase
    .from('night_actions')
    .select('*')
    .eq('room_id', roomId)
    .eq('day_number', dayNumber)
    .single()

  if (error) return null
  return data as NightAction
}

export async function createOrUpdateNightAction(
  roomId: string,
  dayNumber: number,
  updates: Partial<NightAction>
) {
  const existing = await getNightAction(roomId, dayNumber)

  if (existing) {
    const { data, error } = await supabase
      .from('night_actions')
      .update(updates)
      .eq('room_id', roomId)
      .eq('day_number', dayNumber)
      .select()
      .single()

    if (error) throw error
    return data as NightAction
  } else {
    const { data, error } = await supabase
      .from('night_actions')
      .insert({
        room_id: roomId,
        day_number: dayNumber,
        ...updates
      })
      .select()
      .single()

    if (error) throw error
    return data as NightAction
  }
}

// Vote queries
export async function getVotesByDay(roomId: string, dayNumber: number) {
  const { data, error } = await supabase
    .from('votes')
    .select('*')
    .eq('room_id', roomId)
    .eq('day_number', dayNumber)

  if (error) throw error
  return data as Vote[]
}

export async function createOrUpdateVote(
  roomId: string,
  dayNumber: number,
  voterId: string,
  targetId: string | null
) {
  const { data, error } = await supabase
    .from('votes')
    .upsert({
      room_id: roomId,
      day_number: dayNumber,
      voter_id: voterId,
      target_id: targetId
    })
    .select()
    .single()

  if (error) throw error
  return data as Vote
}

// Game log queries
export async function addGameLog(
  roomId: string,
  dayNumber: number,
  phase: 'night' | 'day',
  message: string,
  metadata?: Record<string, any>
) {
  const { data, error } = await supabase
    .from('game_log')
    .insert({
      room_id: roomId,
      day_number: dayNumber,
      phase,
      message,
      metadata
    })
    .select()
    .single()

  if (error) throw error
  return data as GameLog
}

export async function getGameLog(roomId: string) {
  const { data, error } = await supabase
    .from('game_log')
    .select('*')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data as GameLog[]
}

// Cleanup functions
export async function deletePlayer(playerId: string) {
  const { error } = await supabase
    .from('players')
    .delete()
    .eq('id', playerId)

  if (error) throw error
}

export async function cleanupEmptyRooms() {
  // Call the database function
  const { error } = await supabase.rpc('cleanup_empty_rooms')

  if (error) throw error
}

export async function updateRoomActivity(roomId: string) {
  const { error } = await supabase
    .from('rooms')
    .update({ last_activity_at: new Date().toISOString() })
    .eq('id', roomId)

  if (error) throw error
}
