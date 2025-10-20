# Examinly UI Theme & Components

This package contains the complete UI theme and component library exported from the Examinly application.

## Installation

1. Copy the exported files to your project
2. Install dependencies:
   ```bash
   npm install
   # or
   pnpm install
   ```

3. Copy the configuration files to your project root:
   - `tailwind.config.ts`
   - `components.json`
   - Add styles from `globals.css` to your global CSS

4. Set up the theme provider in your app layout

## Components Included

### Core UI Components (shadcn/ui)
- Button, Card, Input, Dialog, Dropdown Menu
- Tabs, Toast, Tooltip, and many more...

### Custom Components
- **Cards**: ImageCard, CtaCard, ProgressCard
- **Buttons**: GradientButton, Button variants
- **Animations**: Scroll animations, stagger effects
- **Effects**: Mouse glow, magnetic buttons

## Usage

Import components from their respective paths:

```tsx
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ImageCard } from '@/components/ui-library/cards/image-card'
import { GradientButton } from '@/components/ui-library/buttons/gradient-button'
```

## Theme Configuration

The theme uses CSS custom properties for easy customization. Edit the values in your global CSS file to change colors, spacing, and other design tokens.

## License

This export is for educational and development purposes.
