'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { supabase } from '@/lib/supabase'
import { createPlayer, updateRoomActivity } from '@/lib/database'
import type { Room } from '@/lib/types'

interface RoomWithPlayerCount extends Room {
  player_count: number
}

export default function JoinPage() {
  const [rooms, setRooms] = useState<RoomWithPlayerCount[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedRoom, setSelectedRoom] = useState<RoomWithPlayerCount | null>(null)
  const [username, setUsername] = useState('')
  const [joining, setJoining] = useState(false)
  const router = useRouter()

  useEffect(() => {
    loadRooms()

    // Optional: Auto-refresh every 5 seconds
    const interval = setInterval(loadRooms, 5000)
    return () => clearInterval(interval)
  }, [])

  async function loadRooms() {
    try {
      // Get all rooms in lobby status
      const { data: roomsData, error: roomsError } = await supabase
        .from('rooms')
        .select('*')
        .eq('status', 'lobby')
        .order('created_at', { ascending: false })

      if (roomsError) throw roomsError

      // Get player counts for each room
      const roomsWithCounts: RoomWithPlayerCount[] = []

      for (const room of roomsData || []) {
        const { count } = await supabase
          .from('players')
          .select('*', { count: 'exact', head: true })
          .eq('room_id', room.id)
          .eq('is_moderator', false)

        roomsWithCounts.push({
          ...room,
          player_count: count || 0
        })
      }

      setRooms(roomsWithCounts)
    } catch (err) {
      console.error('Error loading rooms:', err)
      setError('Failed to load rooms')
    } finally {
      setLoading(false)
    }
  }

  async function handleJoinRoom() {
    if (!selectedRoom || !username.trim()) {
      setError('Please enter your username')
      return
    }

    setJoining(true)
    setError('')

    try {
      // Generate or get session ID
      let sessionId = sessionStorage.getItem('session_id')
      if (!sessionId) {
        sessionId = crypto.randomUUID()
        sessionStorage.setItem('session_id', sessionId)
      }

      // Create player
      await createPlayer(selectedRoom.id, sessionId, username.trim(), false)

      // Update room activity timestamp
      await updateRoomActivity(selectedRoom.id)

      // Navigate to room
      router.push(`/room/${encodeURIComponent(selectedRoom.room_name)}`)
    } catch (err: any) {
      console.error('Error joining room:', err)
      if (err.message?.includes('duplicate')) {
        setError('You are already in this room')
      } else {
        setError('Failed to join room. Please try again.')
      }
      setJoining(false)
    }
  }

  if (selectedRoom) {
    // Username entry modal
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-background">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold mb-2">Join {selectedRoom.room_name}</CardTitle>
            <CardDescription>
              Enter your username to join the game
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Username</label>
              <Input
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleJoinRoom()}
                disabled={joining}
                autoFocus
              />
              {error && (
                <p className="text-sm text-destructive">{error}</p>
              )}
            </div>

            <Button
              onClick={handleJoinRoom}
              disabled={joining || !username.trim()}
              className="w-full"
              size="lg"
            >
              {joining ? 'Joining...' : 'Join Game'}
            </Button>

            <Button
              onClick={() => setSelectedRoom(null)}
              variant="ghost"
              className="w-full"
              disabled={joining}
            >
              ← Back to Room List
            </Button>
          </CardContent>
        </Card>
      </main>
    )
  }

  // Room browser
  return (
    <main className="min-h-screen p-8 bg-background">
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-bold mb-2">Join a Game</CardTitle>
            <CardDescription>
              Select a room to join
            </CardDescription>
          </CardHeader>
        </Card>

        {loading ? (
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-muted-foreground">Loading rooms...</p>
            </CardContent>
          </Card>
        ) : error ? (
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-destructive">{error}</p>
              <Button onClick={loadRooms} className="mt-4">
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : rooms.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center space-y-4">
              <p className="text-muted-foreground">No rooms available</p>
              <p className="text-sm text-muted-foreground">
                Ask your friends to host a game, or go back and host one yourself!
              </p>
              <Button onClick={() => router.push('/')} variant="outline">
                ← Back to Home
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-4">
              {rooms.map((room) => (
                <Card key={room.id} className="hover:border-primary transition-colors cursor-pointer">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-xl font-bold">{room.room_name}</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {room.player_count} {room.player_count === 1 ? 'player' : 'players'}
                        </p>
                      </div>
                      <Button
                        onClick={() => setSelectedRoom(room)}
                        size="lg"
                      >
                        Join
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card>
              <CardContent className="pt-6 text-center">
                <Button onClick={() => router.push('/')} variant="ghost">
                  ← Back to Home
                </Button>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </main>
  )
}
