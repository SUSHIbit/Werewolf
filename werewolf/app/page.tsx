'use client'

import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function Home() {
  const router = useRouter()

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-4xl font-bold mb-2">Werewolf Game</CardTitle>
          <CardDescription>
            Choose how you want to play
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={() => router.push('/host')}
            size="lg"
            className="w-full text-lg h-16"
          >
            🎮 Host Game
          </Button>
          <Button
            onClick={() => router.push('/join')}
            size="lg"
            variant="outline"
            className="w-full text-lg h-16"
          >
            👥 Join Game
          </Button>
          <div className="text-sm text-muted-foreground text-center pt-4 space-y-1">
            <p><strong>Host:</strong> Create a new room and become the moderator</p>
            <p><strong>Join:</strong> Browse and join existing rooms</p>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
