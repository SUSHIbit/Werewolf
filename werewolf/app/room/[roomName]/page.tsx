'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { RoleCard } from '@/components/game/RoleCard'
import { NightPhase } from '@/components/game/NightPhase'
import { DayPhase } from '@/components/game/DayPhase'
import { GameEnd } from '@/components/game/GameEnd'
import { Timer } from '@/components/game/Timer'
import { getRoomByName, getPlayerBySession, createPlayer, updatePlayer, getPlayersByRoom, getNightAction, createOrUpdateNightAction, createOrUpdateVote, updateRoomActivity } from '@/lib/database'
import { supabase } from '@/lib/supabase'
import { checkTownsmenWin, checkWerewolvesWin } from '@/lib/gameLogic'
import type { Room, Player } from '@/lib/types'

export default function RoomPage() {
  const params = useParams()
  const router = useRouter()
  const roomName = params.roomName as string

  const [room, setRoom] = useState<Room | null>(null)
  const [player, setPlayer] = useState<Player | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [nightActionSubmitted, setNightActionSubmitted] = useState(false)
  const [hasVoted, setHasVoted] = useState(false)
  const [deathMessage, setDeathMessage] = useState<string | null>(null)
  const [showRoleReveal, setShowRoleReveal] = useState(false)

  useEffect(() => {
    loadRoom()
  }, [roomName])

  useEffect(() => {
    if (!room) return

    // Subscribe to room changes
    const roomChannel = supabase
      .channel(`room:${room.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'rooms',
        filter: `id=eq.${room.id}`
      }, (payload) => {
        const newRoom = payload.new as Room
        setRoom(newRoom)

        // Reset night action submitted when phase changes
        if (newRoom.status === 'night') {
          setNightActionSubmitted(false)
          setShowRoleReveal(false)
        }
        if (newRoom.status === 'day') {
          setHasVoted(false)
        }
      })
      .subscribe()

    // Subscribe to players changes
    const playersChannel = supabase
      .channel(`players:${room.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'players',
        filter: `room_id=eq.${room.id}`
      }, () => {
        loadPlayers()
      })
      .subscribe()

    loadPlayers()

    return () => {
      supabase.removeChannel(roomChannel)
      supabase.removeChannel(playersChannel)
    }
  }, [room])

  // Show role reveal when game starts
  useEffect(() => {
    if (room?.status === 'night' && player?.role && !showRoleReveal) {
      setShowRoleReveal(true)
      setTimeout(() => {
        setShowRoleReveal(false)
      }, 5000)
    }
  }, [room?.status, player?.role])

  async function loadRoom() {
    try {
      const decodedRoomName = decodeURIComponent(roomName)
      const roomData = await getRoomByName(decodedRoomName)
      if (!roomData) {
        setError('Room not found')
        return
      }
      setRoom(roomData)

      // Get or create player
      const sessionId = sessionStorage.getItem('session_id') || crypto.randomUUID()
      sessionStorage.setItem('session_id', sessionId)

      let playerData = await getPlayerBySession(roomData.id, sessionId)

      if (!playerData) {
        playerData = await createPlayer(roomData.id, sessionId, null, false)
      }

      setPlayer(playerData)
      if (playerData.username) {
        setUsername(playerData.username)
      }
    } catch (err) {
      console.error('Error loading room:', err)
      setError('Failed to load room')
    } finally {
      setLoading(false)
    }
  }

  async function loadPlayers() {
    if (!room) return
    try {
      const playersData = await getPlayersByRoom(room.id)
      setPlayers(playersData)

      // Update player if it changed
      if (player) {
        const updatedPlayer = playersData.find(p => p.id === player.id)
        if (updatedPlayer) {
          setPlayer(updatedPlayer)
        }
      }
    } catch (err) {
      console.error('Error loading players:', err)
    }
  }

  async function handleSetUsername() {
    if (!player || !username.trim()) return

    try {
      const updated = await updatePlayer(player.id, { username: username.trim() })
      setPlayer(updated)
    } catch (err) {
      console.error('Error setting username:', err)
      setError('Failed to set username')
    }
  }

  async function handleToggleReady() {
    if (!player || !player.username) {
      setError('Please set your username first')
      return
    }

    try {
      const updated = await updatePlayer(player.id, { is_ready: !player.is_ready })
      setPlayer(updated)

      // Update room activity
      if (room) {
        await updateRoomActivity(room.id)
      }
    } catch (err) {
      console.error('Error toggling ready:', err)
      setError('Failed to update ready status')
    }
  }

  async function handleNightAction(targetId: string) {
    if (!room || !player) return

    try {
      const nightAction = await getNightAction(room.id, room.current_day)

      if (player.role === 'werewolf') {
        const currentTargets = nightAction?.werewolf_targets || []
        const newTargets = [...currentTargets.filter(id => {
          const targetPlayer = players.find(p => p.id === id)
          return targetPlayer?.role === 'werewolf'
        }), targetId]

        await createOrUpdateNightAction(room.id, room.current_day, {
          werewolf_targets: newTargets
        })
      } else if (player.role === 'doctor') {
        await createOrUpdateNightAction(room.id, room.current_day, {
          doctor_target: targetId
        })
      } else if (player.role === 'detective') {
        const targetPlayer = players.find(p => p.id === targetId)
        const result = targetPlayer?.role === 'werewolf' ? 'Werewolf' : 'Townsman'

        await createOrUpdateNightAction(room.id, room.current_day, {
          detective_target: targetId,
          detective_result: result
        })
      }

      setNightActionSubmitted(true)
    } catch (err) {
      console.error('Error submitting night action:', err)
      setError('Failed to submit action')
    }
  }

  async function handleVote(targetId: string | null) {
    if (!room || !player) return

    try {
      await createOrUpdateVote(room.id, room.current_day, player.id, targetId)
      setHasVoted(true)
    } catch (err) {
      console.error('Error submitting vote:', err)
      setError('Failed to submit vote')
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </main>
    )
  }

  if (error || !room || !player) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-destructive">{error || 'Room not found'}</p>
            <Button onClick={() => router.push('/')} className="mt-4">
              Back to Home
            </Button>
          </CardContent>
        </Card>
      </main>
    )
  }

  // Game ended
  if (room.status === 'ended') {
    const townsmenWin = checkTownsmenWin(players)
    const werewolvesWin = checkWerewolvesWin(players)
    const winner = werewolvesWin ? 'werewolves' : 'townsmen'

    return <GameEnd winner={winner} players={players} isModerator={false} />
  }

  // Show role reveal
  if (showRoleReveal && player.role) {
    return (
      <main className="min-h-screen flex items-center justify-center p-8 bg-background">
        <div className="max-w-md w-full">
          <RoleCard role={player.role} />
        </div>
      </main>
    )
  }

  // Night phase
  if (room.status === 'night' && player.role) {
    return (
      <main className="min-h-screen p-8 bg-background">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-2">Room: {room.room_name}</h1>
            <p className="text-muted-foreground">Night {room.current_day}</p>
          </div>

          <Timer key={`night-${room.current_day}`} duration={room.settings.night_timer} />

          <NightPhase
            room={room}
            player={player}
            players={players}
            onSubmitAction={handleNightAction}
            actionSubmitted={nightActionSubmitted}
          />
        </div>
      </main>
    )
  }

  // Day phase
  if (room.status === 'day' && player.role) {
    return (
      <main className="min-h-screen p-8 bg-background">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-2">Room: {room.room_name}</h1>
            <p className="text-muted-foreground">Day {room.current_day}</p>
          </div>

          <Timer key={`day-${room.current_day}`} duration={room.settings.day_timer} />

          <DayPhase
            room={room}
            player={player}
            players={players}
            deathMessage={deathMessage}
            onSubmitVote={handleVote}
            hasVoted={hasVoted}
          />
        </div>
      </main>
    )
  }

  // Lobby
  const allReady = players.filter(p => !p.is_moderator).every(p => p.is_ready && p.username)

  return (
    <main className="min-h-screen p-8 bg-background">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-2">Room: {room.room_name}</h1>
          <p className="text-muted-foreground">Status: {room.status}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Player Info Card */}
          <Card>
            <CardHeader>
              <CardTitle>Your Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Username</label>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="Enter your username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={!!player.username}
                  />
                  {!player.username && (
                    <Button onClick={handleSetUsername} disabled={!username.trim()}>
                      Set
                    </Button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm">
                  Status: {player.is_ready ? '✅ Ready' : '⏳ Not Ready'}
                </p>
                <Button
                  onClick={handleToggleReady}
                  disabled={!player.username}
                  variant={player.is_ready ? 'secondary' : 'default'}
                  className="w-full"
                >
                  {player.is_ready ? 'Unready' : 'Ready'}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Players List Card */}
          <Card>
            <CardHeader>
              <CardTitle>Players ({players.filter(p => !p.is_moderator).length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {players.filter(p => !p.is_moderator).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-2 rounded bg-secondary"
                  >
                    <span className="font-medium">
                      {p.username || 'Unnamed'}
                    </span>
                    <span>
                      {p.is_ready ? '✅' : '⏳'}
                    </span>
                  </div>
                ))}
                {players.filter(p => !p.is_moderator).length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No players yet
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-muted-foreground">
              {allReady
                ? 'All players ready! Waiting for moderator to start...'
                : 'Waiting for all players to be ready...'}
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
