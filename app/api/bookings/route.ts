import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';

const sql = neon(process.env.DATABASE_URL!);

export async function GET() {
  try {
    const bookings = await sql`
      SELECT event_date, party_name, purpose, address, amount
      FROM bookings
      ORDER BY event_date ASC
    `;
    return NextResponse.json(bookings, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to load bookings.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { event_date, party_name, purpose, address, amount } = await request.json();

    if (!event_date || !party_name || !purpose || !address || !amount) {
      return NextResponse.json({ error: 'Please fill in all fields.' }, { status: 400 });
    }

    const result = await sql`
      INSERT INTO bookings (event_date, party_name, purpose, address, amount)
      VALUES (${event_date}, ${party_name}, ${purpose}, ${address}, ${amount})
      RETURNING *
    `;

    return NextResponse.json(result[0], { status: 201 });
  } catch (error: unknown) {
    const pgError = error as { code?: string };
    if (pgError.code === '23505') {
      return NextResponse.json(
        { error: 'This date is already booked.' },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: 'Could not save booking. Please try again.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const { original_date, event_date, party_name, purpose, address, amount } = await request.json();

    if (!original_date || !event_date || !party_name || !purpose || !address || amount === '' || amount === undefined) {
      return NextResponse.json({ error: 'Please fill in all fields.' }, { status: 400 });
    }

    const result = await sql`
      UPDATE bookings
      SET event_date = ${event_date},
          party_name = ${party_name},
          purpose = ${purpose},
          address = ${address},
          amount = ${amount}
      WHERE event_date = ${original_date}
      RETURNING *
    `;

    if (result.length === 0) {
      return NextResponse.json({ error: 'Booking not found.' }, { status: 404 });
    }

    return NextResponse.json(result[0], { status: 200 });
  } catch (error: unknown) {
    const pgError = error as { code?: string };
    if (pgError.code === '23505') {
      return NextResponse.json(
        { error: 'This date is already booked.' },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: 'Could not update booking.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const event_date = searchParams.get('date');

    if (!event_date) {
      return NextResponse.json({ error: 'Date is required.' }, { status: 400 });
    }

    const result = await sql`
      DELETE FROM bookings
      WHERE event_date = ${event_date}
      RETURNING *
    `;

    if (result.length === 0) {
      return NextResponse.json({ error: 'Booking not found.' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Booking deleted.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: 'Could not delete booking.' }, { status: 500 });
  }
}