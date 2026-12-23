describe('Collaboration & Dynamic Profile Flows', () => {
  beforeEach(() => {
    cy.viewport(1440, 900);
    cy.intercept('GET', '**/api/auth/me', {
      statusCode: 200,
      body: {
        id: 'user-1',
        username: 'ashish',
        displayName: 'Ashish Singh',
        email: 'ashish@syncstream.dev',
        createdAt: '2025-01-15T10:00:00Z',
        title: 'Platform Engineer',
        location: 'Bengaluru, India',
        bio: 'Realtime systems enthusiast',
        avatar: '🐼',
        themeColor: 'purple',
        notificationsEnabled: false,
      },
    }).as('authMe');

    cy.intercept('GET', '**/api/users/me/stats', {
      statusCode: 200,
      body: {
        roomsCount: 2,
        messagesCount: 42,
        threadsCount: 5,
        mentionsCount: 3,
        reactionsCount: 9,
        bookmarksCount: 1,
      },
    }).as('userStats');

    cy.intercept('PUT', '**/api/users/profile', (req) => {
      req.reply({
        statusCode: 200,
        body: {
          id: 'user-1',
          username: 'ashish',
          displayName: 'Ashish Singh',
          avatar: '🐼',
          createdAt: '2025-01-15T10:00:00Z',
          bio: req.body.bio ?? 'Realtime systems enthusiast',
          title: req.body.title ?? 'Platform Engineer',
          location: req.body.location ?? 'Bengaluru, India',
        },
      });
    }).as('updateProfile');

    cy.intercept('GET', '**/api/rooms*', {
      statusCode: 200,
      body: [
        {
          id: 'room-1',
          name: 'General',
          description: 'Team hub',
          ownerId: 'user-1',
          members: ['user-1'],
        },
        {
          id: 'voice-lounge',
          name: 'voice-lounge',
          description: 'Always-on drop-in audio lounge',
          isVoiceChannel: true,
          ownerId: 'system',
          members: ['user-1'],
        },
      ],
    }).as('getRooms');

    cy.intercept('GET', '**/api/rooms/voice-lounges', {
      statusCode: 200,
      body: {
        'voice-lounge': [
          {
            roomId: 'voice-lounge',
            userId: 'user-2',
            username: 'teammate',
            avatar: '🦊',
            muted: false,
            deafened: false,
            speaking: true,
            pttActive: false,
          },
        ],
      },
    }).as('getVoiceLounges');

    cy.intercept('GET', '**/api/rooms/room-1', {
      statusCode: 200,
      body: {
        id: 'room-1',
        name: 'General',
        description: 'Team hub',
        ownerId: 'user-1',
        members: ['user-1'],
      },
    }).as('getRoomDetail');

    cy.intercept('GET', '**/api/rooms/room-1/messages*', {
      statusCode: 200,
      body: {
        content: [
          {
            id: 'msg-poll-1',
            sequenceNumber: 1,
            roomId: 'room-1',
            senderId: 'user-1',
            senderName: 'ashish',
            content: 'Best collaboration tool?',
            messageType: 'POLL',
            createdAt: new Date().toISOString(),
            pollData: {
              question: 'Best collaboration tool?',
              options: ['Whiteboard', 'Tic-Tac-Toe'],
              votes: { 0: ['user-1'] },
              multipleChoice: false,
            },
          },
          {
            id: 'msg-ttt-1',
            sequenceNumber: 2,
            roomId: 'room-1',
            senderId: 'user-1',
            senderName: 'ashish',
            content: 'Tic-Tac-Toe game started',
            messageType: 'GAME_TICTACTOE',
            createdAt: new Date().toISOString(),
            gameData: {
              gameType: 'TICTACTOE',
              board: ['X', null, null, null, null, null, null, null, null],
              player1Id: 'user-1',
              player1Name: 'ashish',
              currentTurnId: null,
              isGameOver: false,
            },
          },
        ],
        last: true,
      },
    }).as('getMessages');

    cy.intercept('GET', '**/api/rooms/room-1/presence', { statusCode: 200, body: {} });
    cy.intercept('GET', '**/api/rooms/room-1/reads', { statusCode: 200, body: [] });
    cy.intercept('GET', '**/api/rooms/unread', { statusCode: 200, body: {} });
    cy.intercept('GET', '**/api/friends*', { statusCode: 200, body: [] });
    cy.intercept('GET', '**/api/emojis', { statusCode: 200, body: [] });
    cy.intercept('GET', '**/api/users/me/bookmarks', { statusCode: 200, body: [] });
    cy.intercept('POST', '**/api/rooms/*/join', {
      statusCode: 200,
      body: { id: 'room-1', name: 'General', members: ['user-1'] },
    }).as('joinRoom');
    cy.intercept('GET', '**/api/notifications*', { statusCode: 200, body: [] });
    cy.intercept('GET', '**/api/health', { statusCode: 200, body: { status: 'UP' } });
  });

  it('renders dynamic user stats and updates profile metadata', () => {
    cy.visit('/profile', {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', 'mock-jwt-token');
        win.localStorage.setItem('username', 'ashish');
      },
    });

    cy.wait('@authMe', { timeout: 15000 });
    cy.wait('@userStats', { timeout: 15000 });
    cy.wait(300);

    cy.contains('Platform Engineer').scrollIntoView().should('exist');
    cy.contains('Bengaluru, India').scrollIntoView().should('exist');
    cy.contains('Joined Jan 15, 2025').scrollIntoView().should('exist');
    cy.contains('42').scrollIntoView().should('exist');

    cy.contains('button', 'Edit About').scrollIntoView().click({ force: true });
    cy.get('input[placeholder="e.g., Full Stack Developer"]').clear({ force: true }).type('Staff Systems Engineer', { force: true });
    cy.contains('button', 'Save').click({ force: true });

    cy.wait('@updateProfile');
    cy.contains('Staff Systems Engineer').scrollIntoView().should('exist');
  });

  it('opens Quick Actions, searches emojis, attaches files, and renders Poll & SyncBot controls', () => {
    cy.visit('/rooms/room-1', {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', 'mock-jwt-token');
        win.localStorage.setItem('username', 'ashish');
      },
    });

    cy.wait('@authMe', { timeout: 15000 });
    cy.wait('@getMessages', { timeout: 15000 });
    cy.wait(300);

    // Poll & Tic-Tac-Toe cards rendered cleanly with SyncBot option
    cy.contains('Best collaboration tool?').scrollIntoView().should('exist');
    cy.contains('Play vs SyncBot 🤖').scrollIntoView().click({ force: true });
    cy.contains('🤖 SyncBot Active').should('exist');

    // Quick Actions (+) popover
    cy.get('button[title="More actions & apps"]').click({ force: true });
    cy.contains('Upload File or Image').should('exist');
    cy.contains('Create a Poll').should('exist');
    cy.contains('Play Tic-Tac-Toe').should('exist');
    cy.contains('Play Skribbl (skribbl.io)').should('exist');
    cy.contains('Roll Dice (1-100)').should('not.exist');
    cy.contains('Record Voice Message').should('exist');

    // Emoji picker English keyword search
    cy.get('button[title="Emoji Picker"]').click({ force: true });
    cy.get('input[placeholder*="Search emojis"]').type('rocket', { force: true });
    cy.contains('button', '🚀').click({ force: true });
    cy.get('textarea').should('contain.value', '🚀');

    // File attachment preview via file input
    cy.get('input[type="file"]').first().selectFile(
      {
        contents: Cypress.Buffer.from('fake image bytes'),
        fileName: 'diagram.png',
        mimeType: 'image/png',
      },
      { force: true }
    );
    cy.contains('diagram.png').should('exist');

    // Persistent Drop-In Voice Lounge sidebar, one-click join, Mute/Deafen/PTT dock
    cy.contains('VOICE LOUNGES').should('exist');
    cy.contains('teammate').should('exist');
    cy.contains('button', 'voice-lounge').click({ force: true });
    cy.get('[data-testid="voice-lounge-dock"]').should('exist');
    cy.contains('Voice Connected').should('exist');
    cy.get('[data-testid="voice-lounge-dock"]').contains('button', 'PTT').click({ force: true });
    cy.contains('Hold Space or Hold Here to Talk').should('exist');
    cy.get('button[title="Disconnect from Voice Lounge"]').click({ force: true });
    cy.get('[data-testid="voice-lounge-dock"]').should('not.exist');
  });

  it('resolves room invite links and renders real room member counts', () => {
    cy.visit('/invite/room-1', {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', 'mock-jwt-token');
        win.localStorage.setItem('username', 'ashish');
      },
    });

    cy.wait('@joinRoom', { timeout: 15000 });
    cy.url({ timeout: 15000 }).should('include', '/rooms/room-1');

    cy.visit('/rooms', {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', 'mock-jwt-token');
        win.localStorage.setItem('username', 'ashish');
      },
    });
    cy.wait('@getRooms', { timeout: 15000 });
    cy.contains('General').should('exist');
    cy.contains('.text-xs', 'Members').parent().should('contain.text', '1');
  });
});
