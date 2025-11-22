import { Component, ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { AlertCircle } from 'lucide-react';

interface Props {
  children: ReactNode;
  productId?: string;
}

interface State {
  hasError: boolean;
}

export class ProductCardErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('ProductCard Error:', {
      productId: this.props.productId,
      error,
      errorInfo
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <Card className="p-4 flex items-center justify-center h-full min-h-[200px]">
          <div className="text-center">
            <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">
              Erro ao carregar produto
            </p>
          </div>
        </Card>
      );
    }

    return this.props.children;
  }
}
