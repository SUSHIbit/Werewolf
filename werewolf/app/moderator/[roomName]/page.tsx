'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { GameEnd } from '@/components/game/GameEnd'
import { Timer } from '@/components/game/Timer'
import { getRoomByName, getPlayersByRoom, updatePlayer, getNightAction, getVotesByDay, addGameLog, deletePlayer, cleanupEmptyRooms, updateRoomActivity } from '@/lib/database'
import { supabase } from '@/lib/supabase'
import { checkTownsmenWin, checkWerewolvesWin, resolveNightActions, resolveVotes } from '@/lib/gameLogic'
import type { Room, Player, PlayerRole } from '@/lib/types'

export default function ModeratorPage() {
  const params = useParams()
  const router = useRouter()
  const roomName = params.roomName as string

  const [room, setRoom] = useState<Room | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Settings
  const [werewolfCount, setWerewolfCount] = useState(1)
  const [doctorCount, setDoctorCount] = useState(1)
  const [detectiveCount, setDetectiveCount] = useState(1)
  const [firstNightKill, setFirstNightKill] = useState(true)
  const [nightTimer, setNightTimer] = useState(30)
  const [dayTimer, setDayTimer] = useState(180)
  const [nightActionData, setNightActionData] = useState<any>(null)
  const [votesData, setVotesData] = useState<any[]>([])

  useEffect(() => {
    loadRoom()
  }, [roomName])

  useEffect(() => {
    if (!room) return

    // Subscribe to room changes
    const roomChannel = supabase
      .channel(`moderator-room:${room.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'rooms',
        filter: `id=eq.${room.id}`
      }, (payload) => {
        setRoom(payload.new as Room)
      })
      .subscribe()

    // Subscribe to players changes
    const playersChannel = supabase
      .channel(`moderator-players:${room.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'players',
        filter: `room_id=eq.${room.id}`
      }, () => {
        loadPlayers()
      })
      .subscribe()

    // Subscribe to night actions changes
    const nightActionsChannel = supabase
      .channel(`moderator-night-actions:${room.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'night_actions',
        filter: `room_id=eq.${room.id}`
      }, async (payload) => {
        const action = payload.new as any
        if (action && action.day_number === room.current_day) {
          setNightActionData(action)
        }
      })
      .subscribe()

    // Subscribe to votes changes
    const votesChannel = supabase
      .channel(`moderator-votes:${room.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'votes',
        filter: `room_id=eq.${room.id}`
      }, async () => {
        loadVotes()
      })
      .subscribe()

    loadPlayers()
    loadNightActions()
    loadVotes()

    return () => {
      supabase.removeChannel(roomChannel)
      supabase.removeChannel(playersChannel)
      supabase.removeChannel(nightActionsChannel)
      supabase.removeChannel(votesChannel)
    }
  }, [room])

  async function loadRoom() {
    try {
      const decodedRoomName = decodeURIComponent(roomName)
      const roomData = await getRoomByName(decodedRoomName)
      if (!roomData) {
        setError('Room not found')
        return
      }

      // Verify this user is the moderator
      const sessionId = sessionStorage.getItem('session_id')
      if (roomData.moderator_session_id !== sessionId) {
        setError('You are not the moderator of this room')
        return
      }

      setRoom(roomData)

      // Load settings
      if (roomData.settings) {
        setFirstNightKill(roomData.settings.first_night_kill_enabled)
        setNightTimer(roomData.settings.night_timer)
        setDayTimer(roomData.settings.day_timer)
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
      setPlayers(playersData.filter(p => !p.is_moderator))
    } catch (err) {
      console.error('Error loading players:', err)
    }
  }

  async function loadNightActions() {
    if (!room) return
    try {
      const action = await getNightAction(room.id, room.current_day)
      setNightActionData(action)
    } catch (err) {
      console.error('Error loading night actions:', err)
    }
  }

  async function loadVotes() {
    if (!room) return
    try {
      const votes = await getVotesByDay(room.id, room.current_day)
      setVotesData(votes)
    } catch (err) {
      console.error('Error loading votes:', err)
    }
  }

  async function handleKickPlayer(playerId: string) {
    try {
      await deletePlayer(playerId)

      // Check if room is now empty and cleanup if needed
      await cleanupEmptyRooms()

      loadPlayers()
    } catch (err) {
      console.error('Error kicking player:', err)
      setError('Failed to kick player')
    }
  }

  async function handleStartGame() {
    if (!room) return

    const nonModeratorPlayers = players.filter(p => !p.is_moderator)

    if (nonModeratorPlayers.length < 4) {
      setError('Need at least 4 players to start')
      return
    }

    const totalRoles = werewolfCount + doctorCount + detectiveCount
    if (totalRoles > nonModeratorPlayers.length) {
      setError('Too many special roles for number of players')
      return
    }

    try {
      // Assign roles randomly
      const shuffled = [...nonModeratorPlayers].sort(() => Math.random() - 0.5)
      const roles: PlayerRole[] = []

      // Add werewolves
      for (let i = 0; i < werewolfCount; i++) {
        roles.push('werewolf')
      }
      // Add doctors
      for (let i = 0; i < doctorCount; i++) {
        roles.push('doctor')
      }
      // Add detectives
      for (let i = 0; i < detectiveCount; i++) {
        roles.push('detective')
      }
      // Fill rest with townsmen
      while (roles.length < shuffled.length) {
        roles.push('townsman')
      }

      // Shuffle roles
      roles.sort(() => Math.random() - 0.5)

      // Assign roles to players
      for (let i = 0; i < shuffled.length; i++) {
        await updatePlayer(shuffled[i].id, { role: roles[i] })
      }

      // Update room settings and status
      await supabase
        .from('rooms')
        .update({
          settings: {
            first_night_kill_enabled: firstNightKill,
            night_timer: nightTimer,
            day_timer: dayTimer
          },
          status: 'night',
          current_day: 1
        })
        .eq('id', room.id)

      await addGameLog(room.id, 1, 'night', 'Game started', {})
      await updateRoomActivity(room.id)
    } catch (err) {
      console.error('Error starting game:', err)
      setError('Failed to start game')
    }
  }

  async function handleEndNight() {
    if (!room) return

    try {
      // Get night actions
      const nightAction = await getNightAction(room.id, room.current_day)

      if (!nightAction) {
        setError('No night actions found')
        return
      }

      // Resolve night actions
      const { killedPlayerId, saved, message } = resolveNightActions(nightAction)

      // Update kill result
      await supabase
        .from('night_actions')
        .update({ kill_result: killedPlayerId })
        .eq('room_id', room.id)
        .eq('day_number', room.current_day)

      // Kill player if not saved
      if (killedPlayerId) {
        await updatePlayer(killedPlayerId, {
          is_alive: false,
          death_info: { cause: 'werewolf', day: room.current_day }
        })

        await addGameLog(room.id, room.current_day, 'night', `${players.find(p => p.id === killedPlayerId)?.username} was killed by werewolves`, { killedPlayerId, saved })
      } else {
        await addGameLog(room.id, room.current_day, 'night', message, { saved })
      }

      // Check win conditions
      const updatedPlayers = await getPlayersByRoom(room.id)
      if (checkWerewolvesWin(updatedPlayers)) {
        await supabase.from('rooms').update({ status: 'ended' }).eq('id', room.id)
        await addGameLog(room.id, room.current_day, 'day', 'Werewolves win!', {})
        return
      }

      // Move to day phase
      await supabase.from('rooms').update({ status: 'day' }).eq('id', room.id)
    } catch (err) {
      console.error('Error ending night:', err)
      setError('Failed to end night phase')
    }
  }

  async function handleEndDay() {
    if (!room) return

    try {
      // Get votes
      const votes = await getVotesByDay(room.id, room.current_day)

      // Resolve votes
      const { eliminatedPlayerId, isTie } = resolveVotes(votes.map(v => ({
        voter_id: v.voter_id,
        target_id: v.target_id
      })))

      if (isTie) {
        setError('Vote tie detected - need revote functionality')
        return
      }

      // Eliminate player if voted out
      if (eliminatedPlayerId) {
        await updatePlayer(eliminatedPlayerId, {
          is_alive: false,
          death_info: { cause: 'voted', day: room.current_day }
        })

        const eliminatedPlayer = players.find(p => p.id === eliminatedPlayerId)
        await addGameLog(room.id, room.current_day, 'day', `${eliminatedPlayer?.username} was eliminated by vote (${eliminatedPlayer?.role})`, { eliminatedPlayerId })
      } else {
        await addGameLog(room.id, room.current_day, 'day', 'Village voted to skip', {})
      }

      // Check win conditions
      const updatedPlayers = await getPlayersByRoom(room.id)
      if (checkTownsmenWin(updatedPlayers)) {
        await supabase.from('rooms').update({ status: 'ended' }).eq('id', room.id)
        await addGameLog(room.id, room.current_day, 'day', 'Townsmen win!', {})
        return
      }
      if (checkWerewolvesWin(updatedPlayers)) {
        await supabase.from('rooms').update({ status: 'ended' }).eq('id', room.id)
        await addGameLog(room.id, room.current_day, 'day', 'Werewolves win!', {})
        return
      }

      // Move to next night
      await supabase
        .from('rooms')
        .update({
          status: 'night',
          current_day: room.current_day + 1
        })
        .eq('id', room.id)
    } catch (err) {
      console.error('Error ending day:', err)
      setError('Failed to end day phase')
    }
  }

  async function handleResetGame() {
    if (!room) return

    try {
      // Reset all players
      for (const player of players) {
        await updatePlayer(player.id, {
          role: null,
          is_alive: true,
          is_ready: false,
          death_info: null
        })
      }

      // Reset room
      await supabase
        .from('rooms')
        .update({
          status: 'lobby',
          current_day: 0
        })
        .eq('id', room.id)
    } catch (err) {
      console.error('Error resetting game:', err)
      setError('Failed to reset game')
    }
  }

  async function handleDeleteRoom() {
    if (!room || !confirm('Are you sure you want to delete this room? All players will be kicked.')) return

    try {
      const sessionId = sessionStorage.getItem('session_id')
      const response = await fetch('/api/room/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomName: room.room_name, sessionId })
      })

      if (!response.ok) {
        const data = await response.json()
        setError(data.error || 'Failed to delete room')
        return
      }

      // Redirect to home
      router.push('/')
    } catch (err) {
      console.error('Error deleting room:', err)
      setError('Failed to delete room')
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </main>
    )
  }

  if (error && error.includes('not the moderator')) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-destructive">{error}</p>
            <Button onClick={() => router.push('/')} className="mt-4">
              Back to Home
            </Button>
          </CardContent>
        </Card>
      </main>
    )
  }

  if (!room) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </main>
    )
  }

  // Game ended
  if (room.status === 'ended') {
    const werewolvesWin = checkWerewolvesWin(players)
    const winner = werewolvesWin ? 'werewolves' : 'townsmen'

    return <GameEnd winner={winner} players={players} onRestart={handleResetGame} isModerator={true} />
  }

  // Active game (night or day)
  if (room.status === 'night' || room.status === 'day') {
    const alivePlayers = players.filter(p => p.is_alive)
    const werewolves = players.filter(p => p.role === 'werewolf')

    return (
      <main className="min-h-screen p-8 bg-background">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-2">Moderator Panel - {room.status.toUpperCase()}</h1>
            <p className="text-muted-foreground">Day {room.current_day} | Room: {room.room_name}</p>
          </div>

          <Timer
            key={`${room.status}-${room.current_day}`}
            duration={room.status === 'night' ? room.settings.night_timer : room.settings.day_timer}
          />

          <div className="grid md:grid-cols-2 gap-6">
            {/* Alive Players */}
            <Card>
              <CardHeader>
                <CardTitle>Alive Players ({alivePlayers.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {alivePlayers.map(p => (
                    <div key={p.id} className="p-3 rounded bg-secondary">
                      <p className="font-medium">{p.username}</p>
                      <p className="text-sm text-muted-foreground">
                        Role: {p.role} {p.role === 'werewolf' && '🐺'}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Dead Players */}
            <Card>
              <CardHeader>
                <CardTitle>Dead Players ({players.length - alivePlayers.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {players.filter(p => !p.is_alive).map(p => (
                    <div key={p.id} className="p-3 rounded bg-secondary">
                      <p className="font-medium">{p.username} - {p.role}</p>
                      <p className="text-sm text-muted-foreground">
                        Killed: Day {p.death_info?.day} ({p.death_info?.cause})
                      </p>
                    </div>
                  ))}
                  {alivePlayers.length === players.length && (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No deaths yet
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Night Actions Monitor */}
          {room.status === 'night' && (
            <Card>
              <CardHeader>
                <CardTitle>Night Actions (Live)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="p-3 rounded bg-secondary">
                    <p className="font-medium mb-1">Werewolves</p>
                    <p className="text-sm">
                      {nightActionData?.werewolf_targets?.length > 0
                        ? `Targeting: ${nightActionData.werewolf_targets.map((id: string) => players.find(p => p.id === id)?.username).join(', ')}`
                        : 'No target selected yet'}
                    </p>
                  </div>
                  <div className="p-3 rounded bg-secondary">
                    <p className="font-medium mb-1">Doctor</p>
                    <p className="text-sm">
                      {nightActionData?.doctor_target
                        ? `Saving: ${players.find(p => p.id === nightActionData.doctor_target)?.username}`
                        : 'No target selected yet'}
                    </p>
                  </div>
                  <div className="p-3 rounded bg-secondary">
                    <p className="font-medium mb-1">Detective</p>
                    <p className="text-sm">
                      {nightActionData?.detective_target
                        ? `Investigating: ${players.find(p => p.id === nightActionData.detective_target)?.username} (Result: ${nightActionData.detective_result})`
                        : 'No target selected yet'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Vote Monitor */}
          {room.status === 'day' && (
            <Card>
              <CardHeader>
                <CardTitle>Votes (Live) - {votesData.length}/{alivePlayers.length} submitted</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {alivePlayers.map(p => {
                    const vote = votesData.find(v => v.voter_id === p.id)
                    const targetPlayer = vote?.target_id ? players.find(pl => pl.id === vote.target_id) : null
                    return (
                      <div key={p.id} className="p-3 rounded bg-secondary flex justify-between">
                        <p className="font-medium">{p.username}</p>
                        <p className="text-sm text-muted-foreground">
                          {vote ? (targetPlayer ? `Voted: ${targetPlayer.username}` : 'Voted: Skip') : 'Not voted'}
                        </p>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Phase Control */}
          <Card>
            <CardContent className="pt-6">
              <div className="text-center space-y-4">
                <p className="text-muted-foreground">
                  {room.status === 'night' && 'Waiting for night actions to complete...'}
                  {room.status === 'day' && 'Waiting for voting to complete...'}
                </p>
                <Button
                  onClick={room.status === 'night' ? handleEndNight : handleEndDay}
                  size="lg"
                  className="w-full max-w-md"
                >
                  {room.status === 'night' ? 'End Night → Start Day' : 'End Day → Start Night'}
                </Button>
                {error && !error.includes('not the moderator') && (
                  <p className="text-sm text-destructive">{error}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    )
  }

  // Lobby
  const allReady = players.every(p => p.is_ready && p.username)

  return (
    <main className="min-h-screen p-8 bg-background">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-2">Moderator Panel</h1>
          <p className="text-muted-foreground">Room: {room.room_name}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Players List */}
          <Card>
            <CardHeader>
              <CardTitle>Players ({players.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {players.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-3 rounded bg-secondary"
                  >
                    <div>
                      <p className="font-medium">
                        {p.username || 'Unnamed'}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {p.is_ready ? '✅ Ready' : '⏳ Not Ready'}
                      </p>
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleKickPlayer(p.id)}
                    >
                      Kick
                    </Button>
                  </div>
                ))}
                {players.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No players yet. Share the room name with your friends!
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Game Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Game Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Werewolves</label>
                <Input
                  type="number"
                  min="1"
                  value={werewolfCount}
                  onChange={(e) => setWerewolfCount(parseInt(e.target.value) || 1)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Doctors</label>
                <Input
                  type="number"
                  min="0"
                  value={doctorCount}
                  onChange={(e) => setDoctorCount(parseInt(e.target.value) || 0)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Detectives</label>
                <Input
                  type="number"
                  min="0"
                  value={detectiveCount}
                  onChange={(e) => setDetectiveCount(parseInt(e.target.value) || 0)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Night Timer (seconds)</label>
                <Input
                  type="number"
                  min="10"
                  value={nightTimer}
                  onChange={(e) => setNightTimer(parseInt(e.target.value) || 30)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Day Timer (seconds)</label>
                <Input
                  type="number"
                  min="30"
                  value={dayTimer}
                  onChange={(e) => setDayTimer(parseInt(e.target.value) || 180)}
                />
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="firstNightKill"
                  checked={firstNightKill}
                  onChange={(e) => setFirstNightKill(e.target.checked)}
                  className="w-4 h-4"
                />
                <label htmlFor="firstNightKill" className="text-sm font-medium">
                  Allow first night kill
                </label>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Start Game Section */}
        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-2">
                {players.length < 4 && 'Need at least 4 players to start'}
                {players.length >= 4 && !allReady && 'Waiting for all players to be ready...'}
                {players.length >= 4 && allReady && 'All players ready! You can start the game.'}
              </p>
              <Button
                onClick={handleStartGame}
                disabled={players.length < 4}
                size="lg"
                className="w-full max-w-md"
              >
                {allReady ? 'Start Game' : 'Force Start Game'}
              </Button>
              {error && !error.includes('not the moderator') && (
                <p className="text-sm text-destructive mt-2">{error}</p>
              )}
            </div>

            <div className="text-sm text-muted-foreground text-center">
              <p>
                Townsmen: {players.length - werewolfCount - doctorCount - detectiveCount}
              </p>
              <p className="mt-1 text-xs">
                Total players: {players.length} | Special roles: {werewolfCount + doctorCount + detectiveCount}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Delete Room Section */}
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <div className="text-center space-y-2">
              <p className="text-sm text-muted-foreground">
                Delete this room and kick all players
              </p>
              <Button
                onClick={handleDeleteRoom}
                variant="destructive"
                size="lg"
                className="w-full max-w-md"
              >
                Delete Room
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
