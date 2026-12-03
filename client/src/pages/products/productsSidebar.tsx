import { useEffect, useState } from "react";
import { NavLink, useParams } from "react-router-dom";

import type { Product } from "../../types";

type Language = "sv" | "en";

type Subcategory = {
  name: {
    sv: string;
    en: string;
  };
  slug: string;
  subcategories?: Subcategory[];
};

type ProductsSidebarProps = {
  products: Product[];
  language: Language;
  getSubcategory: (product: Product) => string;
  subcategories: Subcategory[];
};

export default function ProductsSidebar({
  products,
  language,
  getSubcategory,
  subcategories,
}: ProductsSidebarProps) {
  const { kategori, produkttyp, underkategori } = useParams();

  const [isEnamelOpen, setIsEnamelOpen] = useState(kategori === "emalj");
  const [isCreativeWoodOpen, setIsCreativeWoodOpen] = useState(
    kategori === "kreativa-traprodukter",
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isHouseNumbersOpen, setIsHouseNumbersOpen] = useState(
    underkategori === "husnummer" ||
      underkategori === "husnummer-med-namn" ||
      underkategori === "husnummer-siffror" ||
      underkategori === "speciella-skyltar",
  );
  const [isVintageOpen, setIsVintageOpen] = useState(
    underkategori === "automotive" ||
      underkategori?.startsWith("vintage-") === true,
  );

  const [openProductType, setOpenProductType] = useState<
    "egen-design" | "standardprodukter" | null
  >(
    produkttyp === "egen-design" || produkttyp === "standardprodukter"
      ? produkttyp
      : null,
  );

  useEffect(() => {
    if (kategori === "emalj") {
      setIsEnamelOpen(true);
    }

    if (kategori === "kreativa-traprodukter") {
      setIsCreativeWoodOpen(true);
    }

    if (produkttyp === "egen-design" || produkttyp === "standardprodukter") {
      setOpenProductType(produkttyp);
    } else {
      setOpenProductType(null);
    }
  }, [kategori, produkttyp]);

  useEffect(() => {
    if (
      underkategori === "automotive" ||
      underkategori?.startsWith("vintage-")
    ) {
      setIsVintageOpen(true);
    }
  }, [underkategori]);

  useEffect(() => {
    if (
      underkategori === "husnummer" ||
      underkategori === "husnummer-med-namn" ||
      underkategori === "husnummer-siffror" ||
      underkategori === "speciella-skyltar"
    ) {
      setIsHouseNumbersOpen(true);
    }
  }, [underkategori]);

  // Bara underkategorier som faktiskt har EC-produkter
  const customDesignSubcategories = subcategories.filter((subcategory) =>
    products.some(
      (product) =>
        !product.is_hidden &&
        product.type === "EC" &&
        getSubcategory(product) === subcategory.slug,
    ),
  );

  // Bara underkategorier som faktiskt har ES-produkter
  const standardSubcategories = subcategories.filter((subcategory) =>
    products.some(
      (product) =>
        !product.is_hidden &&
        product.type === "ES" &&
        getSubcategory(product) === subcategory.slug,
    ),
  );

  const vintageCategory = subcategories.find(
    (subcategory) => subcategory.slug === "automotive",
  );

  return (
    <aside className="products-sidebar">
      <button
        type="button"
        className="products-mobile-toggle"
        onClick={() => setIsMobileMenuOpen((open) => !open)}
        aria-expanded={isMobileMenuOpen}
        aria-controls="products-sidebar-content"
      >
        <span>{language === "sv" ? "Produkter" : "Products"}</span>
        <span aria-hidden="true">{isMobileMenuOpen ? "−" : "+"}</span>
      </button>

      <div
        id="products-sidebar-content"
        className={`products-sidebar-content ${
          isMobileMenuOpen ? "products-sidebar-content--open" : ""
        }`}
      >
        {/* ALLA PRODUKTER
      <NavLink
        to="/produkter"
        end
        className={({ isActive }) =>
          isActive
            ? "sidebar-all active"
            : "sidebar-all"
        }
      >
        {language === "sv"
          ? "Alla produkter"
          : "All products"}
      </NavLink> */}

        {/* EMALJ */}
        <div className="sidebar-category">
          <div className="sidebar-menu-row">
            <NavLink
              to="/produkter/emalj/valj"
              end
              className={({ isActive }) =>
                isActive
                  ? "sidebar-category-link active"
                  : "sidebar-category-link"
              }
              onClick={() => setIsEnamelOpen(true)}
            >
              {language === "sv" ? "Emalj" : "Enamel"}
            </NavLink>

            <button
              type="button"
              className="sidebar-toggle"
              onClick={() => {
                setIsEnamelOpen((open) => !open);

                if (isEnamelOpen) {
                  setOpenProductType(null);
                }
              }}
              aria-label={
                isEnamelOpen
                  ? language === "sv"
                    ? "Stäng Emalj"
                    : "Close Enamel"
                  : language === "sv"
                    ? "Öppna Emalj"
                    : "Open Enamel"
              }
            >
              {isEnamelOpen ? "−" : "+"}
            </button>
          </div>

          {isEnamelOpen && (
            <div className="sidebar-product-types">
              {/* EGEN DESIGN */}
              <div className="sidebar-product-type">
                <div className="sidebar-menu-row">
                  <NavLink
                    to="/produkter/emalj/egen-design"
                    end
                    className={({ isActive }) =>
                      isActive
                        ? "sidebar-type-link active"
                        : "sidebar-type-link"
                    }
                    onClick={() => setOpenProductType("egen-design")}
                  >
                    {language === "sv" ? "Egen design" : "Custom design"}
                  </NavLink>

                  <button
                    type="button"
                    className="sidebar-toggle sidebar-toggle-small"
                    onClick={() =>
                      setOpenProductType((current) =>
                        current === "egen-design" ? null : "egen-design",
                      )
                    }
                    aria-label={
                      openProductType === "egen-design"
                        ? language === "sv"
                          ? "Stäng Egen design"
                          : "Close Custom design"
                        : language === "sv"
                          ? "Öppna Egen design"
                          : "Open Custom design"
                    }
                  >
                    {openProductType === "egen-design" ? "−" : "+"}
                  </button>
                </div>

                {openProductType === "egen-design" && (
                  <ul className="sidebar-subcategories">
                    {customDesignSubcategories.map((subcategory) => (
                      <li key={`custom-${subcategory.slug}`}>
                        {subcategory.slug === "husnummer" ? (
                          <>
                            <div className="sidebar-menu-row">
                              <NavLink
                                to="/produkter/emalj/egen-design/husnummer"
                                className={({ isActive }) =>
                                  isActive
                                    ? "sidebar-sub-link active"
                                    : "sidebar-sub-link"
                                }
                              >
                                {subcategory.name[language]}
                              </NavLink>

                              <button
                                type="button"
                                className="sidebar-toggle sidebar-toggle-small"
                                onClick={() =>
                                  setIsHouseNumbersOpen((open) => !open)
                                }
                                aria-expanded={isHouseNumbersOpen}
                                aria-label={
                                  language === "sv"
                                    ? "Visa eller dölj husnummerskyltar"
                                    : "Show or hide house number signs"
                                }
                              >
                                {isHouseNumbersOpen ? "−" : "+"}
                              </button>
                            </div>

                            {isHouseNumbersOpen && (
                              <ul className="sidebar-subcategories">
                                {subcategory.subcategories?.map(
                                  (houseNumber) => (
                                    <li key={houseNumber.slug}>
                                      <NavLink
                                        to={`/produkter/emalj/egen-design/${houseNumber.slug}`}
                                        className={({ isActive }) =>
                                          isActive
                                            ? "sidebar-sub-link active"
                                            : "sidebar-sub-link"
                                        }
                                      >
                                        {houseNumber.name[language]}
                                      </NavLink>
                                    </li>
                                  ),
                                )}
                              </ul>
                            )}
                          </>
                        ) : (
                          <NavLink
                            to={`/produkter/emalj/egen-design/${subcategory.slug}`}
                            className={({ isActive }) =>
                              isActive
                                ? "sidebar-sub-link active"
                                : "sidebar-sub-link"
                            }
                          >
                            {subcategory.name[language]}
                          </NavLink>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* STANDARDPRODUKTER */}
              <div className="sidebar-product-type">
                <div className="sidebar-menu-row">
                  <NavLink
                    to="/produkter/emalj/standardprodukter"
                    end
                    className={({ isActive }) =>
                      isActive
                        ? "sidebar-type-link active"
                        : "sidebar-type-link"
                    }
                    onClick={() => setOpenProductType("standardprodukter")}
                  >
                    {language === "sv"
                      ? "Standardprodukter"
                      : "Standard products"}
                  </NavLink>

                  <button
                    type="button"
                    className="sidebar-toggle sidebar-toggle-small"
                    onClick={() =>
                      setOpenProductType((current) =>
                        current === "standardprodukter"
                          ? null
                          : "standardprodukter",
                      )
                    }
                    aria-label={
                      openProductType === "standardprodukter"
                        ? language === "sv"
                          ? "Stäng Standardprodukter"
                          : "Close Standard products"
                        : language === "sv"
                          ? "Öppna Standardprodukter"
                          : "Open Standard products"
                    }
                  >
                    {openProductType === "standardprodukter" ? "−" : "+"}
                  </button>
                </div>

                {openProductType === "standardprodukter" && (
                  <ul className="sidebar-subcategories">
                    {standardSubcategories.map((subcategory) => (
                      <li key={`standard-${subcategory.slug}`}>
                        {subcategory.slug === "automotive" ? (
                          <>
                            <div className="sidebar-menu-row">
                              <NavLink
                                to="/produkter/emalj/standardprodukter/automotive"
                                className={({ isActive }) =>
                                  isActive
                                    ? "sidebar-sub-link active"
                                    : "sidebar-sub-link"
                                }
                              >
                                {subcategory.name[language]}
                              </NavLink>

                              <button
                                type="button"
                                className="sidebar-toggle sidebar-toggle-small"
                                onClick={() =>
                                  setIsVintageOpen((open) => !open)
                                }
                                aria-expanded={isVintageOpen}
                                aria-label={
                                  language === "sv"
                                    ? "Visa eller dölj vintageskyltar"
                                    : "Show or hide vintage signs"
                                }
                              >
                                {isVintageOpen ? "−" : "+"}
                              </button>
                            </div>

                            {isVintageOpen && (
                              <ul className="sidebar-subcategories">
                                {vintageCategory?.subcategories?.map(
                                  (vintage) => (
                                    <li key={vintage.slug}>
                                      <NavLink
                                        to={`/produkter/emalj/standardprodukter/${vintage.slug}`}
                                        className={({ isActive }) =>
                                          isActive
                                            ? "sidebar-sub-link active"
                                            : "sidebar-sub-link"
                                        }
                                      >
                                        {vintage.name[language]}
                                      </NavLink>
                                    </li>
                                  ),
                                )}
                              </ul>
                            )}
                          </>
                        ) : (
                          <NavLink
                            to={`/produkter/emalj/standardprodukter/${subcategory.slug}`}
                            className={({ isActive }) =>
                              isActive
                                ? "sidebar-sub-link active"
                                : "sidebar-sub-link"
                            }
                          >
                            {subcategory.name[language]}
                          </NavLink>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        {/* KREATIVA TRÄPRODUKTER */}
        <div className="sidebar-category">
          <div className="sidebar-menu-row">
            <NavLink
              to="/produkter/kreativa-traprodukter"
              end
              className={({ isActive }) =>
                isActive
                  ? "sidebar-category-link active"
                  : "sidebar-category-link"
              }
              onClick={() => setIsCreativeWoodOpen(true)}
            >
              {language === "sv"
                ? "Kreativa träprodukter"
                : "Creative wooden products"}
            </NavLink>

            <button
              type="button"
              className="sidebar-toggle"
              onClick={() => setIsCreativeWoodOpen((open) => !open)}
              aria-expanded={isCreativeWoodOpen}
              aria-label={
                language === "sv"
                  ? "Visa eller dölj kreativa träprodukter"
                  : "Show or hide creative wooden products"
              }
            >
              {isCreativeWoodOpen ? "−" : "+"}
            </button>
          </div>

          {isCreativeWoodOpen && (
            <ul className="sidebar-subcategories">
              <li>
                <NavLink
                  to="/produkter/kreativa-traprodukter/julens-namnkulor"
                  className={({ isActive }) =>
                    isActive ? "sidebar-sub-link active" : "sidebar-sub-link"
                  }
                >
                  {language === "sv"
                    ? "Julens namnkulor"
                    : "Personalized Christmas baubles"}
                </NavLink>
              </li>

              <li>
                <NavLink
                  to="/produkter/kreativa-traprodukter/julens-namnglod"
                  className={({ isActive }) =>
                    isActive ? "sidebar-sub-link active" : "sidebar-sub-link"
                  }
                >
                  {language === "sv"
                    ? "Julens namnglöd"
                    : "Personalized Christmas glow"}
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/produkter/kreativa-traprodukter/utskurna-traportratt"
                  className={({ isActive }) =>
                    isActive ? "sidebar-sub-link active" : "sidebar-sub-link"
                  }
                >
                  {language === "sv"
                    ? "Utskurna träporträtt"
                    : "Cut-out wooden portraits"}
                </NavLink>
              </li>
            </ul>
          )}
        </div>

        {/* BILDGRAVYR */}
        <div className="sidebar-category">
          <NavLink
            to="/produkter/bildgravyr"
            end
            className={({ isActive }) =>
              isActive
                ? "sidebar-category-link active"
                : "sidebar-category-link"
            }
          >
            {language === "sv" ? "Bildgravyr" : "Photo engraving"}
          </NavLink>
        </div>

        {/* PRESENTKORT */}
        <div className="sidebar-category">
          <NavLink
            to="/produkter/presentkort"
            className={({ isActive }) =>
              isActive
                ? "sidebar-category-link active"
                : "sidebar-category-link"
            }
          >
            {language === "sv" ? "Presentkort" : "Gift cards"}
          </NavLink>
        </div>

        {/* KOMMANDE PRODUKTER */}
        <div className="sidebar-category">
          <NavLink
            to="/produkter/kommande-produkter"
            end
            className={({ isActive }) =>
              isActive
                ? "sidebar-category-link active"
                : "sidebar-category-link"
            }
          >
            {language === "sv" ? "Kommande produkter" : "Upcoming products"}
          </NavLink>
        </div>
      </div>
    </aside>
  );
}
