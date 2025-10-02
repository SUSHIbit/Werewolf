'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import type { Player } from '@/lib/types'
import { getRoleDisplayName } from '@/lib/gameLogic'

interface GameEndProps {
  winner: 'townsmen' | 'werewolves'
  players: Player[]
  onRestart?: () => void
  isModerator: boolean
}

export function GameEnd({ winner, players, onRestart, isModerator }: GameEndProps) {
  const werewolves = players.filter(p => p.role === 'werewolf' && !p.is_moderator)
  const townsmen = players.filter(p => p.role !== 'werewolf' && !p.is_moderator)

  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-background">
      <div className="max-w-4xl w-full space-y-6">
        {/* Winner announcement */}
        <Card className="border-2 border-primary">
          <CardHeader className="text-center">
            <div className="text-6xl mb-4">
              {winner === 'werewolves' ? '🐺' : '🎉'}
            </div>
            <CardTitle className="text-4xl">
              {winner === 'werewolves' ? 'Werewolves Win!' : 'Townsmen Win!'}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-lg text-muted-foreground">
              {winner === 'werewolves'
                ? 'The werewolves have taken over the town!'
                : 'The townsmen have eliminated all werewolves!'}
            </p>
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Werewolves */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span>🐺</span>
                <span>Werewolves</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {werewolves.map(p => (
                  <div
                    key={p.id}
                    className="p-3 rounded bg-secondary"
                  >
                    <p className="font-medium">{p.username}</p>
                    <p className="text-sm text-muted-foreground">
                      {p.is_alive ? '✅ Survived' : '💀 Eliminated'}
                      {p.death_info && ` - Day ${p.death_info.day}`}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Townsmen */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span>👥</span>
                <span>Townsmen</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {townsmen.map(p => (
                  <div
                    key={p.id}
                    className="p-3 rounded bg-secondary"
                  >
                    <p className="font-medium">
                      {p.username} - {getRoleDisplayName(p.role)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {p.is_alive ? '✅ Survived' : '💀 Eliminated'}
                      {p.death_info && ` - Day ${p.death_info.day} (${p.death_info.cause})`}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Moderator controls */}
        {isModerator && onRestart && (
          <Card>
            <CardContent className="pt-6 text-center">
              <Button onClick={onRestart} size="lg" className="w-full max-w-md">
                Start New Game
              </Button>
            </CardContent>
          </Card>
        )}

        {!isModerator && (
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-muted-foreground">
                Waiting for moderator to start a new game...
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
