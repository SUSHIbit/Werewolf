'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { createRoom, createPlayer } from '@/lib/database'

export default function HostPage() {
  const [roomName, setRoomName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleCreateRoom = async () => {
    if (!roomName.trim()) {
      setError('Please enter a room name')
      return
    }

    setLoading(true)
    setError('')

    try {
      // Generate or get session ID
      let sessionId = sessionStorage.getItem('session_id')
      if (!sessionId) {
        sessionId = crypto.randomUUID()
        sessionStorage.setItem('session_id', sessionId)
      }

      // Create room
      const newRoom = await createRoom(roomName.trim(), sessionId)

      // Create moderator player
      await createPlayer(newRoom.id, sessionId, null, true)

      // Navigate to moderator panel
      router.push(`/moderator/${encodeURIComponent(roomName.trim())}`)
    } catch (err: any) {
      console.error('Error creating room:', err)
      if (err.message?.includes('duplicate') || err.code === '23505') {
        setError('Room name already exists. Please choose another name.')
      } else {
        setError('Failed to create room. Please try again.')
      }
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold mb-2">Host a Game</CardTitle>
          <CardDescription>
            Create a new room and become the moderator
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Room Name</label>
            <Input
              type="text"
              placeholder="Enter room name"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateRoom()}
              disabled={loading}
              autoFocus
            />
            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}
          </div>

          <Button
            onClick={handleCreateRoom}
            disabled={loading || !roomName.trim()}
            className="w-full"
            size="lg"
          >
            {loading ? 'Creating Room...' : 'Create Room'}
          </Button>

          <Button
            onClick={() => router.push('/')}
            variant="ghost"
            className="w-full"
            disabled={loading}
          >
            ← Back to Home
          </Button>

          <div className="text-sm text-muted-foreground text-center pt-2">
            <p>You will become the moderator and control the game</p>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
