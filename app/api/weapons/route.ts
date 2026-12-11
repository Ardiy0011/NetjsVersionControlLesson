// API route for weapons management
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/sample-db/db'

// Use weapons from our sample database
const weaponsData = db.weapons

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500))
  
  if (id) {
    const weapon = weaponsData.find(w => w.id === id)
    if (weapon) {
      return NextResponse.json({ success: true, data: weapon })
    }
    return NextResponse.json({ success: false, message: 'Weapon not found' }, { status: 404 })
  }
  
  return NextResponse.json({ 
    success: true, 
    data: weaponsData,
    total: weaponsData.length 
  })
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  
  console.log('POST /api/weapons - Request body:', JSON.stringify(body, null, 2));
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 300))
  
  // Handle both single item and collection posts
  try {
    const items = Array.isArray(body) ? body : [body];
    console.log('Items to add:', JSON.stringify(items, null, 2));
    
    // Use the new dbOperations helper to add items
    const { dbOperations } = await import('@/sample-db/db');
    const addedItems = dbOperations.addToCollection('weapons', items);
    
    console.log('Added items:', JSON.stringify(addedItems, null, 2));
    
    return NextResponse.json({ 
      success: true, 
      data: addedItems,
      message: `${addedItems.length} weapon(s) registered successfully` 
    });
  } catch (error) {
    console.error('Error adding weapons:', error);
    return NextResponse.json({ 
      success: false, 
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    }, { status: 400 });
  }
}

export async function PUT(request: NextRequest) {
  const body = await request.json()
  const { id, ...updateData } = body
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 300))
  
  const weaponIndex = weaponsData.findIndex(w => w.id === id)
  if (weaponIndex === -1) {
    return NextResponse.json({ success: false, message: 'Weapon not found' }, { status: 404 })
  }
  
  weaponsData[weaponIndex] = { ...weaponsData[weaponIndex], ...updateData }
  
  return NextResponse.json({ 
    success: true, 
    data: weaponsData[weaponIndex],
    message: 'Weapon updated successfully' 
  })
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 300))
  
  const weaponIndex = weaponsData.findIndex(w => w.id === id!)
  if (weaponIndex === -1) {
    return NextResponse.json({ success: false, message: 'Weapon not found' }, { status: 404 })
  }
  
  weaponsData.splice(weaponIndex, 1)
  
  return NextResponse.json({ 
    success: true,
    message: 'Weapon deleted successfully' 
  })
}
