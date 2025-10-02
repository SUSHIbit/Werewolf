import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const { roomName, sessionId } = await req.json();

    if (!roomName || !sessionId) {
      return NextResponse.json(
        { error: 'Room name and session ID required' },
        { status: 400 }
      );
    }

    // Get room
    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .select('id, moderator_session_id, status')
      .eq('room_name', roomName)
      .single();

    if (roomError || !room) {
      return NextResponse.json(
        { error: 'Room not found' },
        { status: 404 }
      );
    }

    // Verify moderator
    if (room.moderator_session_id !== sessionId) {
      return NextResponse.json(
        { error: 'Only moderator can delete room' },
        { status: 403 }
      );
    }

    // Only allow deletion in lobby
    if (room.status !== 'lobby') {
      return NextResponse.json(
        { error: 'Can only delete rooms in lobby status' },
        { status: 400 }
      );
    }

    // Delete all players first (cascade should handle this, but being explicit)
    await supabase
      .from('players')
      .delete()
      .eq('room_id', room.id);

    // Delete room
    const { error: deleteError } = await supabase
      .from('rooms')
      .delete()
      .eq('id', room.id);

    if (deleteError) {
      return NextResponse.json(
        { error: 'Failed to delete room' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting room:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
