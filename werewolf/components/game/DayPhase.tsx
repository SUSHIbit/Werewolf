'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'
import { getVotesByDay } from '@/lib/database'
import type { Player, Room, Vote } from '@/lib/types'

interface DayPhaseProps {
  room: Room
  player: Player
  players: Player[]
  deathMessage: string | null
  onSubmitVote: (targetId: string | null) => void
  hasVoted: boolean
}

export function DayPhase({ room, player, players, deathMessage, onSubmitVote, hasVoted }: DayPhaseProps) {
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null)
  const [votes, setVotes] = useState<Vote[]>([])
  const [voteCount, setVoteCount] = useState<Record<string, number>>({})

  const alivePlayers = players.filter(p => p.is_alive && !p.is_moderator)

  // Subscribe to votes for real-time updates
  useEffect(() => {
    if (!room) return

    // Load initial votes
    loadVotes()

    // Subscribe to votes changes
    const channel = supabase
      .channel(`votes:${room.id}:${room.current_day}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'votes',
        filter: `room_id=eq.${room.id}`
      }, () => {
        loadVotes()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [room.id, room.current_day])

  async function loadVotes() {
    try {
      const votesData = await getVotesByDay(room.id, room.current_day)
      setVotes(votesData)

      // Calculate vote counts
      const counts: Record<string, number> = {}
      votesData.forEach(vote => {
        const targetId = vote.target_id || 'skip'
        counts[targetId] = (counts[targetId] || 0) + 1
      })
      setVoteCount(counts)
    } catch (err) {
      console.error('Error loading votes:', err)
    }
  }

  return (
    <div className="space-y-6">
      {/* Morning announcement */}
      {deathMessage && (
        <Card className="border-destructive">
          <CardContent className="pt-6 text-center">
            <p className="text-lg font-medium">{deathMessage}</p>
          </CardContent>
        </Card>
      )}

      {/* Discussion phase */}
      <Card>
        <CardHeader>
          <CardTitle>Day {room.current_day} - Discussion</CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          <p className="text-muted-foreground">
            Discuss with your fellow players via voice chat
          </p>
          <p className="text-sm text-muted-foreground mt-2">
            Timer: {room.settings.day_timer} seconds (controlled by moderator)
          </p>
        </CardContent>
      </Card>

      {/* Voting phase */}
      {player.is_alive ? (
        <Card>
          <CardHeader>
            <CardTitle>Vote to Eliminate</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="font-medium mb-3">Choose a player to eliminate (or skip):</p>
              <div className="grid grid-cols-2 gap-2">
                {alivePlayers.map(p => {
                  if (p.id === player.id) return null
                  return (
                    <Button
                      key={p.id}
                      variant={selectedTarget === p.id ? 'default' : 'outline'}
                      onClick={() => setSelectedTarget(p.id)}
                      disabled={hasVoted}
                      className="w-full"
                    >
                      {p.username}
                    </Button>
                  )
                })}
                <Button
                  variant={selectedTarget === 'skip' ? 'secondary' : 'outline'}
                  onClick={() => setSelectedTarget('skip')}
                  disabled={hasVoted}
                  className="w-full col-span-2"
                >
                  Skip Vote
                </Button>
              </div>
            </div>

            <Button
              onClick={() => onSubmitVote(selectedTarget === 'skip' ? null : selectedTarget)}
              disabled={!selectedTarget || hasVoted}
              className="w-full"
            >
              {hasVoted ? 'Vote Submitted (Can Change)' : 'Submit Vote'}
            </Button>

            <p className="text-sm text-muted-foreground text-center">
              You can change your vote before time runs out
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-muted-foreground">
              You are spectating as a ghost - you cannot vote
            </p>
          </CardContent>
        </Card>
      )}

      {/* Alive players list with vote status */}
      <Card>
        <CardHeader>
          <CardTitle>Alive Players ({alivePlayers.length}) - Votes Submitted: {votes.length}/{alivePlayers.length}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2">
            {alivePlayers.map(p => {
              const hasVotedPlayer = votes.some(v => v.voter_id === p.id)
              const votesForPlayer = voteCount[p.id] || 0
              return (
                <div
                  key={p.id}
                  className="p-2 rounded bg-secondary text-center"
                >
                  <p className="font-medium">
                    {p.username} {p.id === player.id && '(You)'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {hasVotedPlayer ? '✅ Voted' : '⏳ Waiting'}
                    {votesForPlayer > 0 && ` • ${votesForPlayer} vote${votesForPlayer > 1 ? 's' : ''}`}
                  </p>
                </div>
              )
            })}
          </div>
          <div className="mt-4 text-center text-sm text-muted-foreground">
            <p>Skip votes: {voteCount['skip'] || 0}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
