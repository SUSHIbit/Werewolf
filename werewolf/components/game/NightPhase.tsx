'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'
import { getNightAction } from '@/lib/database'
import type { Player, Room, NightAction } from '@/lib/types'

interface NightPhaseProps {
  room: Room
  player: Player
  players: Player[]
  onSubmitAction: (targetId: string) => void
  actionSubmitted: boolean
}

export function NightPhase({ room, player, players, onSubmitAction, actionSubmitted }: NightPhaseProps) {
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null)
  const [detectiveResult, setDetectiveResult] = useState<string | null>(null)
  const [nightAction, setNightAction] = useState<NightAction | null>(null)

  const isFirstNight = room.current_day === 1
  const firstNightKillDisabled = !room.settings.first_night_kill_enabled

  const alivePlayers = players.filter(p => p.is_alive && !p.is_moderator && p.id !== player.id)
  const werewolves = players.filter(p => p.role === 'werewolf' && p.is_alive)

  // Subscribe to night actions for real-time updates
  useEffect(() => {
    if (!room) return

    // Load initial night action
    loadNightAction()

    // Subscribe to night actions changes
    const channel = supabase
      .channel(`night-actions:${room.id}:${room.current_day}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'night_actions',
        filter: `room_id=eq.${room.id}`
      }, (payload) => {
        const newAction = payload.new as NightAction
        if (newAction.day_number === room.current_day) {
          setNightAction(newAction)

          // Update detective result if available
          if (player.role === 'detective' && newAction.detective_result && newAction.detective_target) {
            const targetPlayer = players.find(p => p.id === newAction.detective_target)
            setDetectiveResult(`${targetPlayer?.username} is a ${newAction.detective_result}`)
          }
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [room.id, room.current_day, player.role])

  async function loadNightAction() {
    try {
      const action = await getNightAction(room.id, room.current_day)
      if (action) {
        setNightAction(action)

        // Load detective result if available
        if (player.role === 'detective' && action.detective_result && action.detective_target) {
          const targetPlayer = players.find(p => p.id === action.detective_target)
          setDetectiveResult(`${targetPlayer?.username} is a ${action.detective_result}`)
        }
      }
    } catch (err) {
      console.error('Error loading night action:', err)
    }
  }

  // Werewolf view
  if (player.role === 'werewolf') {
    if (isFirstNight && firstNightKillDisabled) {
      return (
        <Card>
          <CardHeader>
            <CardTitle>Night {room.current_day} - Werewolf</CardTitle>
          </CardHeader>
          <CardContent className="text-center py-8">
            <p className="text-lg mb-4">🌙 First night - No killing allowed</p>
            <p className="text-sm text-muted-foreground">
              The moderator has disabled first night kills. Rest easy tonight.
            </p>
            {werewolves.length > 1 && (
              <div className="mt-6">
                <p className="font-medium mb-2">Fellow Werewolves:</p>
                {werewolves.map(w => (
                  <p key={w.id} className="text-sm">
                    {w.username} {w.id === player.id && '(You)'}
                  </p>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )
    }

    return (
      <Card>
        <CardHeader>
          <CardTitle>Night {room.current_day} - Werewolf</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {werewolves.length > 1 && (
            <div className="bg-secondary p-3 rounded">
              <p className="font-medium mb-2">Fellow Werewolves:</p>
              {werewolves.map(w => (
                <p key={w.id} className="text-sm">
                  {w.username} {w.id === player.id && '(You)'}
                </p>
              ))}
            </div>
          )}

          <div>
            <p className="font-medium mb-3">Choose your target:</p>
            <div className="grid grid-cols-2 gap-2">
              {alivePlayers.map(p => (
                <Button
                  key={p.id}
                  variant={selectedTarget === p.id ? 'default' : 'outline'}
                  onClick={() => setSelectedTarget(p.id)}
                  disabled={actionSubmitted}
                  className="w-full"
                >
                  {p.username}
                </Button>
              ))}
            </div>
          </div>

          <Button
            onClick={() => selectedTarget && onSubmitAction(selectedTarget)}
            disabled={!selectedTarget || actionSubmitted}
            className="w-full"
          >
            {actionSubmitted ? 'Action Submitted' : 'Confirm Kill'}
          </Button>
        </CardContent>
      </Card>
    )
  }

  // Doctor view
  if (player.role === 'doctor') {
    const allPlayers = players.filter(p => p.is_alive && !p.is_moderator)

    return (
      <Card>
        <CardHeader>
          <CardTitle>Night {room.current_day} - Doctor</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="font-medium mb-3">Choose who to save:</p>
            <div className="grid grid-cols-2 gap-2">
              {allPlayers.map(p => (
                <Button
                  key={p.id}
                  variant={selectedTarget === p.id ? 'default' : 'outline'}
                  onClick={() => setSelectedTarget(p.id)}
                  disabled={actionSubmitted}
                  className="w-full"
                >
                  {p.username} {p.id === player.id && '(You)'}
                </Button>
              ))}
            </div>
          </div>

          <Button
            onClick={() => selectedTarget && onSubmitAction(selectedTarget)}
            disabled={!selectedTarget || actionSubmitted}
            className="w-full"
          >
            {actionSubmitted ? 'Action Submitted' : 'Confirm Save'}
          </Button>
        </CardContent>
      </Card>
    )
  }

  // Detective view
  if (player.role === 'detective') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Night {room.current_day} - Detective</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="font-medium mb-3">Choose who to investigate:</p>
            <div className="grid grid-cols-2 gap-2">
              {alivePlayers.map(p => (
                <Button
                  key={p.id}
                  variant={selectedTarget === p.id ? 'default' : 'outline'}
                  onClick={() => setSelectedTarget(p.id)}
                  disabled={actionSubmitted}
                  className="w-full"
                >
                  {p.username}
                </Button>
              ))}
            </div>
          </div>

          <Button
            onClick={() => selectedTarget && onSubmitAction(selectedTarget)}
            disabled={!selectedTarget || actionSubmitted}
            className="w-full"
          >
            {actionSubmitted ? 'Action Submitted' : 'Investigate'}
          </Button>

          {detectiveResult && (
            <div className="bg-secondary p-4 rounded text-center">
              <p className="font-medium">Investigation Result:</p>
              <p className="text-lg mt-2">{detectiveResult}</p>
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  // Townsman or dead player - waiting screen
  return (
    <Card>
      <CardHeader>
        <CardTitle>Night {room.current_day}</CardTitle>
      </CardHeader>
      <CardContent className="text-center py-12">
        <div className="space-y-4">
          <div className="animate-pulse">
            <p className="text-6xl mb-4">🌙</p>
            <p className="text-xl font-medium">The night is dark...</p>
          </div>
          <p className="text-muted-foreground">
            {player.is_alive
              ? 'Wait while others perform their night actions'
              : 'You are spectating as a ghost'
            }
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
