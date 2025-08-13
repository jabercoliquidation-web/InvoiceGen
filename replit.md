# Invoice Generator Application

## Overview

This is a modern full-stack web application for generating professional invoices with comprehensive database storage and management capabilities. The application features a React-based frontend with Arabic interface support, thermal printer compatibility, and an Express.js backend with PostgreSQL database integration. Key functionality includes creating invoices, automatic sequential invoice numbering, database storage with full CRUD operations, thermal printer support (58mm, 80mm, A4), print/PDF export with paper size selection, and invoice history management.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client-side application is built with **React 18** using TypeScript and follows modern React patterns:

- **UI Framework**: Utilizes shadcn/ui components built on top of Radix UI primitives for consistent, accessible interface elements
- **Styling**: TailwindCSS with CSS variables for theming and responsive design
- **State Management**: React Hook Form with Zod validation for form handling and validation
- **Data Fetching**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Build Tool**: Vite for fast development and optimized production builds

The application uses a component-based architecture with reusable UI components in the `/components/ui` directory, following the shadcn/ui pattern for maintainability and consistency.

### Backend Architecture
The server-side is built with **Express.js** using TypeScript and follows a clean, modular structure:

- **Framework**: Express.js with TypeScript for type safety
- **Database Layer**: Drizzle ORM for type-safe database operations
- **Storage Pattern**: Implements a storage interface pattern with both in-memory and database implementations
- **API Design**: RESTful API structure with `/api` prefix for all endpoints
- **Development Setup**: Hot reload with tsx for rapid development

The backend uses a layered architecture separating routes, storage interfaces, and business logic for better maintainability and testability.

### Data Storage Solutions
The application supports multiple storage strategies through an interface-based approach:

- **Production Database**: PostgreSQL with Neon Database serverless integration
- **Development Storage**: In-memory storage implementation for development and testing
- **ORM**: Drizzle ORM provides type-safe database operations and migrations
- **Schema Management**: Shared schema definitions between client and server using Drizzle-Zod integration

The database schema currently includes a users table with authentication fields, designed to be extended for invoice-related entities.

### Authentication and Authorization
Basic user management infrastructure is in place:

- **User Schema**: Defined with username/password authentication
- **Session Management**: Uses connect-pg-simple for PostgreSQL-backed sessions
- **Storage Interface**: Implements user CRUD operations with both in-memory and database backends

The authentication system is designed to be extended with proper session management and role-based access control.

## External Dependencies

### Core Framework Dependencies
- **@neondatabase/serverless**: Serverless PostgreSQL driver for Neon Database integration
- **drizzle-orm** & **drizzle-kit**: Type-safe ORM and database toolkit for schema management
- **express**: Web framework for the backend API
- **react** & **react-dom**: Frontend framework and rendering

### UI and Styling
- **@radix-ui/***: Comprehensive set of accessible UI primitives for components
- **tailwindcss**: Utility-first CSS framework for styling
- **class-variance-authority**: Utility for creating variant-based component APIs
- **clsx** & **tailwind-merge**: Utilities for conditional CSS class handling

### Form Management and Validation
- **react-hook-form**: Performant forms with minimal re-renders
- **@hookform/resolvers**: Validation resolver integration
- **zod**: TypeScript schema validation library
- **drizzle-zod**: Integration between Drizzle schemas and Zod validation

### Development and Build Tools
- **vite**: Fast build tool and development server
- **typescript**: Static type checking
- **esbuild**: Fast JavaScript bundler for production builds
- **tsx**: TypeScript execution environment for development

### Additional Utilities
- **@tanstack/react-query**: Server state management and caching
- **wouter**: Lightweight routing library
- **date-fns**: Date manipulation utility library
- **nanoid**: URL-safe unique string generator