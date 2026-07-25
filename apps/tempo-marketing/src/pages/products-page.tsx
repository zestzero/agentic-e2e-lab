import { tempoLocators, tempoProducts, type TempoProductId } from '@domain/tempo';
import { useState } from 'react';
import { AppLink } from '../routing.js';

export function ProductsPage() {
  const [selectedProductId, setSelectedProductId] = useState<TempoProductId>('plan');
  const selectedProduct =
    tempoProducts.find((product) => product.id === selectedProductId) ?? tempoProducts[0];

  return (
    <section className="products-page page-section">
      <div className="page-intro centered">
        <p className="eyebrow">The Tempo method</p>
        <h1>Three small practices. One better week.</h1>
        <p>Move naturally from deciding what matters to protecting the time and learning from what happened.</p>
      </div>

      <div
        aria-label="Tempo products"
        className="product-tabs"
        data-testid={tempoLocators.productTabs.testId}
        role="tablist"
      >
        {tempoProducts.map((product, index) => (
          <button
            aria-controls="tempo-product-panel"
            aria-selected={selectedProduct.id === product.id}
            data-testid={`${tempoLocators.productTabs.tabTestIdPrefix}-${product.id}`}
            id={`tempo-product-tab-${product.id}`}
            key={product.id}
            onClick={() => setSelectedProductId(product.id)}
            role="tab"
            tabIndex={selectedProduct.id === product.id ? 0 : -1}
            type="button"
          >
            <span>0{index + 1}</span>
            {product.label}
          </button>
        ))}
      </div>

      <article
        aria-labelledby={`tempo-product-tab-${selectedProduct.id}`}
        className={`product-panel product-${selectedProduct.id}`}
        data-testid={tempoLocators.productPanel.testId}
        id="tempo-product-panel"
        role="tabpanel"
      >
        <div className="product-copy">
          <p className="eyebrow">{selectedProduct.eyebrow}</p>
          <h2>{selectedProduct.heading}</h2>
          <p>{selectedProduct.copy}</p>
          <strong>{selectedProduct.highlight}</strong>
          <AppLink className="text-link" to="/pricing">
            Find your plan <span aria-hidden="true">→</span>
          </AppLink>
        </div>
        <div className="product-visual" aria-hidden="true">
          <div className="visual-toolbar">
            <i />
            <i />
            <i />
          </div>
          <div className="visual-line wide" />
          <div className="visual-line medium" />
          <div className="visual-focus">
            <span>{selectedProduct.label}</span>
            <strong>{selectedProduct.highlight}</strong>
          </div>
          <div className="visual-line short" />
        </div>
      </article>
    </section>
  );
}
