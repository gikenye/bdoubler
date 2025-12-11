import { NextRequest, NextResponse } from 'next/server';
import { NeynarAPIClient, Configuration } from '@neynar/nodejs-sdk';

const config = new Configuration({
  apiKey: process.env.NEYNAR_API_KEY || '',
});

const client = new NeynarAPIClient(config);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get('address');

  if (!address) {
    return NextResponse.json({ error: 'Address parameter is required' }, { status: 400 });
  }

  try {
    const result = await client.fetchBulkUsersByEthOrSolAddress({
      addresses: [address]
    });

    // The response structure is: { "address": [userObject] }
    const addressKey = address.toLowerCase();
    const users = result[addressKey] || result[address];
    
    if (users && Array.isArray(users) && users.length > 0) {
      return NextResponse.json({ user: users[0] });
    } else {
      return NextResponse.json({ user: null });
    }
  } catch (error) {
    console.error('Error fetching user by address:', error);
    return NextResponse.json({ error: 'Failed to fetch user' }, { status: 500 });
  }
}