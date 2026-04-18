import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic();

export async function POST(req: NextRequest) {
  try {
    const { gameState, availablePatches, playerButtons, opponentButtons,
            playerTime, opponentTime, playerIncome, emptySquares } = await req.json();

    const prompt = `You are the AI opponent in a digital Patchwork board game. Analyze the situation and provide strategic commentary on your move.

Current game state:
- Your buttons: ${playerButtons}
- Opponent's buttons: ${opponentButtons}
- Your time position: ${playerTime}/53
- Opponent's time position: ${opponentTime}/53
- Your button income: ${playerIncome} per income event
- Your empty squares: ${emptySquares} (each costs -2 points at game end)

Available patches to buy (you can only see the first 3):
${availablePatches.map((p: {cost: number; time: number; buttons: number; cells: number}, i: number) =>
  `  Option ${i+1}: costs ${p.cost} buttons, takes ${p.time} time, gives +${p.buttons} income, ${p.cells} cells`
).join('\n')}

The AI has decided to: ${gameState.decision}

In 1-2 sentences, explain this move strategically as if you're a thoughtful board game player. Be concise and specific about the tradeoffs.`;

    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 150,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = message.content[0].type === 'text' ? message.content[0].text : '';
    return NextResponse.json({ commentary: text });
  } catch {
    return NextResponse.json({ commentary: '' });
  }
}
