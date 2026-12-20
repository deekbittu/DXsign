// Catches a crash in part of the interface, records it, and shows a calm message with
// a way to recover instead of a blank screen.
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button, View } from '@adobe/react-spectrum';
import { messages } from '../messages';
import { ProblemAlert } from './ProblemAlert';
import { getProblemReporter } from './problems';

interface CrashBoundaryProps {
  children: ReactNode;
  /** Names the part of the app, for the error log. */
  area: string;
  onReload?: () => void;
}

interface CrashBoundaryState {
  details: string | null;
}

export class CrashBoundary extends Component<CrashBoundaryProps, CrashBoundaryState> {
  override state: CrashBoundaryState = { details: null };

  static getDerivedStateFromError(): Partial<CrashBoundaryState> {
    return { details: '' };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    const problem = getProblemReporter().report('viewCrashed', error, this.props.area);
    this.setState({ details: `${problem.details}\n${info.componentStack ?? ''}`.trim() });
  }

  override render() {
    if (this.state.details === null) return this.props.children;
    const reload =
      this.props.onReload ??
      (() => {
        window.location.reload();
      });
    return (
      <View padding="size-200">
        <ProblemAlert
          text={messages.errors.viewCrashed}
          details={this.state.details}
          actions={
            <Button variant="accent" onPress={reload}>
              {messages.problems.reloadApp}
            </Button>
          }
        />
      </View>
    );
  }
}
