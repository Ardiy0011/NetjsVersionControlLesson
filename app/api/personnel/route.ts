// API route for personnel management
import { NextRequest, NextResponse } from 'next/server'
import { db, dbOperations } from '@/sample-db/db'
import { Personnel } from '@/types/personnel'

console.log('Personnel API route loaded');

export async function GET(request: NextRequest) {
  console.log('Personnel GET - Fetching personnel from database');
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 400))
  
  if (id) {
    console.log('Personnel GET - Fetching single personnel with id:', id);
    const personnel = db.personnel as Personnel[];
    const person = personnel.find(p => p.id === id)
    if (person) {
      console.log('Personnel GET - Found personnel:', person);
      return NextResponse.json({ success: true, data: person })
    }
    console.log('Personnel GET - Personnel not found');
    return NextResponse.json({ success: false, message: 'Personnel not found' }, { status: 404 })
  }
  
  console.log('Personnel GET - Fetching all personnel');
  const allPersonnel = db.personnel as Personnel[];
  console.log('Personnel GET - Found personnel count:', allPersonnel.length);
  
  return NextResponse.json({ 
    success: true, 
    data: allPersonnel,
    total: allPersonnel.length 
  })
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  console.log('Personnel POST - Request body:', body);
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 350))
  
  try {
    let responseData;
    
    if (Array.isArray(body)) {
      console.log('Personnel POST - Adding multiple items:', body);
      const addedItems = dbOperations.addToCollection('personnel', body);
      console.log('Personnel POST - Added items:', addedItems);
      responseData = addedItems;
    } else {
      console.log('Personnel POST - Adding single item:', body);
      const addedItem = dbOperations.addItem('personnel', body);
      console.log('Personnel POST - Added item:', addedItem);
      responseData = addedItem;
    }
    
    return NextResponse.json({ 
      success: true, 
      data: responseData,
      message: 'Personnel added successfully' 
    })
  } catch (error) {
    console.error('Personnel POST - Error adding personnel:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to add personnel' 
    }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  const body = await request.json()
  const { id, ...updateData } = body
  console.log('Personnel PUT - Updating personnel:', id, updateData);
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 350))
  
  try {
    const updatedItem = dbOperations.updateItem('personnel', id, updateData);
    if (!updatedItem) {
      return NextResponse.json({ success: false, message: 'Personnel not found' }, { status: 404 })
    }
    
    console.log('Personnel PUT - Updated item:', updatedItem);
    return NextResponse.json({ 
      success: true, 
      data: updatedItem,
      message: 'Personnel updated successfully' 
    })
  } catch (error) {
    console.error('Personnel PUT - Error updating personnel:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to update personnel' 
    }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  console.log('Personnel DELETE - Deleting personnel:', id);
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 350))
  
  if (!id) {
    return NextResponse.json({ success: false, message: 'Personnel ID required' }, { status: 400 })
  }
  
  try {
    const deleted = dbOperations.deleteItem('personnel', id);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Personnel not found' }, { status: 404 })
    }
    
    console.log('Personnel DELETE - Deleted personnel:', id);
    return NextResponse.json({ 
      success: true,
      message: 'Personnel deleted successfully' 
    })
  } catch (error) {
    console.error('Personnel DELETE - Error deleting personnel:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to delete personnel' 
    }, { status: 500 })
  }
}
