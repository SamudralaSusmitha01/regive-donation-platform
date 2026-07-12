import { useState } from "react";
import { ITEM_CATEGORIES } from "../lib/categories.js";
import { getCategoryMeta } from "../lib/categoryMeta.js";
import "./ItemCart.css";

function confidenceTier(score) {
  if (score >= 0.85) return "high";
  if (score >= 0.7) return "medium";
  return "low";
}

let manualIdCounter = 0;

/**
 * ItemCart
 *
 * Editable review UI for AI-detected items (Module 1, Weeks 1-2).
 * Donors can rename, recategorize, adjust quantity, remove incorrect
 * detections, or add an item the model missed.
 *
 * Props:
 *  - initialItems: detections from runDetection()
 *  - onSubmit(items): called when the donor confirms the cart
 *  - onBack(): called to go back and retake photos
 */
export default function ItemCart({ initialItems, detectionError, onSubmit, onBack }) {
  const [items, setItems] = useState(initialItems);

  const updateItem = (id, patch) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const removeItem = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const addManualItem = () => {
    manualIdCounter += 1;
    setItems((prev) => [
      ...prev,
      {
        id: `manual-${manualIdCounter}`,
        sourcePhotoId: null,
        sourceThumbnail: null,
        category: ITEM_CATEGORIES[0],
        label: "",
        quantity: 1,
        confidence: null // null marks a manually-added item, not AI-detected
      }
    ]);
  };

  const changeQty = (id, delta) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item
      )
    );
  };

  const readyToSubmit = items.length > 0 && items.every((i) => i.label.trim().length > 0);

  return (
    <div className="item-cart">
      <div className="item-cart__header">
        <h2 className="item-cart__title">Review detected items</h2>
        <p className="item-cart__subtitle">
          Edit anything the AI got wrong, adjust quantities, or remove items before submitting.
        </p>
      </div>

      {items.length === 0 && (
        <div className="item-cart__empty">
          {detectionError
            ? `Detection couldn't run (${detectionError}). Add your items manually below.`
            : "No items recognized in your photos. Add them manually below, or go back and retake photos."}
        </div>
      )}

      {items.map((item) => (
        <div className="item-cart__row" key={item.id}>
          {item.sourceThumbnail ? (
            <img className="item-cart__thumb" src={item.sourceThumbnail} alt="" />
          ) : (
            <div className="item-cart__thumb" />
          )}

          <div className="item-cart__info">
            <div className="item-cart__label-row">
              <input
                className="item-cart__label-input"
                value={item.label}
                placeholder="Item name"
                onChange={(e) => updateItem(item.id, { label: e.target.value })}
              />
            </div>
            <div className="item-cart__meta-row">
              <div
                className="item-cart__category-select-wrap"
                style={{ "--cat-color": getCategoryMeta(item.category).color, "--cat-tint": getCategoryMeta(item.category).tint }}
              >
                {(() => {
                  const Icon = getCategoryMeta(item.category).icon;
                  return <Icon size={13} strokeWidth={2.25} className="item-cart__category-icon" />;
                })()}
                <select
                  className="item-cart__category-select"
                  value={item.category}
                  onChange={(e) => updateItem(item.id, { category: e.target.value })}
                >
                  {ITEM_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {getCategoryMeta(cat).label}
                    </option>
                  ))}
                </select>
              </div>
              {item.confidence !== null && (
                <span className={`item-cart__confidence item-cart__confidence--${confidenceTier(item.confidence)}`}>
                  {Math.round(item.confidence * 100)}% match
                </span>
              )}
              {item.confidence === null && (
                <span className="item-cart__confidence item-cart__confidence--manual">Added manually</span>
              )}
            </div>
          </div>

          <div className="item-cart__qty">
            <button className="item-cart__qty-btn" onClick={() => changeQty(item.id, -1)} aria-label="Decrease quantity">
              −
            </button>
            <span className="item-cart__qty-value">{item.quantity}</span>
            <button className="item-cart__qty-btn" onClick={() => changeQty(item.id, 1)} aria-label="Increase quantity">
              +
            </button>
          </div>

          <button className="item-cart__remove" onClick={() => removeItem(item.id)} aria-label="Remove item">
            ✕
          </button>
        </div>
      ))}

      <button className="item-cart__add-row" onClick={addManualItem}>
        + Add an item the AI missed
      </button>

      <div className="item-cart__footer">
        <button onClick={onBack}>Retake photos</button>
        <button onClick={() => onSubmit(items)} disabled={!readyToSubmit}>
          Confirm {items.length > 0 ? `(${items.length})` : ""}
        </button>
      </div>
    </div>
  );
}
