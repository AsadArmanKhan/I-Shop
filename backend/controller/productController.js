const ProductModel = require("../model/productModel");
const { createUniqueImageName, publicPath } = require("../helper");
const fs = require("fs");
const productModel = require("../model/productModel");
const categoryModel = require("../model/categoryModel");
const colorModel = require("../model/colorModel");

const productController = {

    async create(req, res) {
        // console.log(req.body.orignalPrice);
        // return
        try {
            const image = req.files?.thumbnail
            if (!image || !req.body.name || !req.body.slug) {
                return res.send({ msg: "All field are required", flag: 0 });

            }
            const ProductImage = createUniqueImageName(image.name)
            const destination = publicPath("images", "product", ProductImage)

            image.mv(
                destination,
                async (error) => {
                    if (error) {
                        return res.send({ msg: "Unbale to upload product image", flag: 0 })
                    } else {
                        const category = new ProductModel({
                            ...req.body,
                            thumbnail: ProductImage,
                            colors: JSON.parse(req.body.colors)
                        })

                        await category.save().then(() => {
                            res.send({ msg: "Product created successfully", flag: 1 })
                        }).catch((err) => {
                            return res.send({ msg: "Unable to create product", flag: 0 })
                        })

                    }

                }
            )





        } catch (err) {
            console.log(err)
            res.send({ msg: "Internal server error", flag: 0 })
        }


    },
    async getdata(req, res) {
        try {
            const id = req.params.id;
            const filterQuery = {};

            // Filter by categorySlug
            if (req.query.categorySlug) {
                const category = await categoryModel.findOne({ slug: req.query.categorySlug });
                if (category) {
                    filterQuery.categoryId = category._id;
                }
                // Filter by colorSlug
                if (req.query.colorSlug) {
                    const color = await colorModel.findOne({ slug: req.query.colorSlug });
                    if (color) {
                        filterQuery.colors = { $in: [color._id] };
                    }
                }
            }

            // Filter by price range. Existing documents store finalPrice as a
            // string, so compare numeric values instead of raw BSON values.
            const priceConditions = [];
            if (req.query.minPrice) {
                priceConditions.push({ $gte: [{ $toDouble: "$finalPrice" }, Number(req.query.minPrice)] });
            }
            if (req.query.maxPrice) {
                priceConditions.push({ $lte: [{ $toDouble: "$finalPrice" }, Number(req.query.maxPrice)] });
            }
            if (priceConditions.length === 1) {
                filterQuery.$expr = priceConditions[0];
            } else if (priceConditions.length > 1) {
                filterQuery.$expr = { $and: priceConditions };
            }

            console.log("Filter Query:", filterQuery);

            let products;
            if (id) {
                products = await ProductModel.findById(id);
            } else {
                products = await ProductModel.find(filterQuery)
                    .limit(Number(req.query.limit) || 0)
                    .populate(["colors"]);
            }

            if (!products) {
                return res.send({ msg: "No product found", flag: 0 });
            }

            res.send({ msg: "Product fetched successfully", flag: 1, products });

        } catch (err) {
            console.log(err);
            res.send({ msg: "Internal server error", flag: 0 });
        }
    },


    // async getdata(req, res) {
    //     try {
    //         const id = req.params.id;
    //         // let products = null;
    //         const filterQuery = {};
    //         if (req.query.categorySlug) {
    //             // console.log(req.query.categorySlug);
    //             const category = await categoryModel.findOne({ slug: req.query.categorySlug })
    //             console.log(category._id);
    //             filterQuery.categoryId = category._id
    //             // console.log(categoryId);
    //             if (req.query.colorSlug) {
    //                 const color = await colorModel.findOne({ slug: req.query.colorSlug })
    //                 filterQuery.colors = { $in: [color._id] };
    //             }
    //         }
    //         console.log(filterQuery);
    //         // console.log(req.query), "asad"

    //         if (id) {
    //             products = await ProductModel.findById(id)

    //         } else {
    //             products = await ProductModel.find(filterQuery).limit(req.query.limit || 0).populate(["colors"]);
    //         }

    //         if (!products) {
    //             return res.send({ msg: "No product found", flag: 0 });
    //         }
    //         res.send({ msg: "Product fetched successfully", flag: 1, products })


    //     } catch (err) {
    //         res.send({ msg: "Internal server error", flag: 0 })
    //     }


    // },
    async status(req, res) {
        try {

            const id = req.params.id;
            const flag = req.body.flag;
            const product = await ProductModel.findById(id);
            if (!product) {
                return res.send({ msg: "No product found", flag: 0 });
            }
            const productStatus = {};  //status:
            let msg = ""
            if (flag === 1) {
                productStatus.status = !product.status;
                msg = "status"

            } else if (flag === 2) {
                productStatus.stock = !product.stock
                msg = "stock"


            } else if (flag === 3) {
                productStatus.topSelling = !product.topSelling
                msg = "topSelling"

            }
            console.log(productStatus)

            await ProductModel.updateOne(
                { _id: id },
                {
                    $set: productStatus

                }
            ).then(
                () => {
                    res.send(
                        {
                            msg: `Product ${msg}  update`,
                            flag: 1
                        }
                    )

                }
            ).catch(
                () => {
                    res.send(
                        {
                            msg: "Unable to update status",
                            flag: 0
                        }
                    )

                }
            )

        } catch (error) {
            res.send({ msg: "Internal server error", flag: 0 })
        }
    },
    async delete(req, res) {
        try {
            const id = req.params.id;
            const product = await ProductModel.findById(id)

            if (!product) {
                return res.send({ msg: "No product found", flag: 0 });
            }

            const result = await ProductModel.deleteOne({ _id: id })
            if (result.deletedCount === 1) {
                const thumbnailPath = publicPath("images", "product", product.thumbnail);
                if (product.thumbnail && fs.existsSync(thumbnailPath)) {
                    fs.unlinkSync(thumbnailPath);
                }
                res.send({ msg: `Product delete`, flag: 1 })
            } else {
                res.send({ msg: "Unable to delete product", flag: 0 })
            }

        } catch (error) {
            res.send({ msg: "Internal server error", flag: 0 })
        }
    },
    async update(req, res) {
        try {
            const id = req.params.id;
            // The admin form posts "thumbnail"; older clients used "Image".
            const image = req.files?.thumbnail || req.files?.Image || null;
            const product = await productModel.findById(id);
            if (!product) {
                return res.send({ msg: "No product found", flag: 0 })
            }

            const colors = req.body.colors
                ? JSON.parse(req.body.colors)
                : product.colors;

            if (image) {
                const productImage = createUniqueImageName(image.name);
                const destination = publicPath("images", "product", productImage);

                return image.mv(destination, async (err) => {
                    if (err) {
                        return res.send({ msg: "Unable to update Product Image ", flag: 0 })
                    }

                    try {
                        await ProductModel.updateOne(
                            { _id: id },
                            {
                                ...req.body,
                                thumbnail: productImage,
                                colors,
                            },
                        );
                        const oldImagePath = publicPath("images", "product", product.thumbnail || "");
                        if (product.thumbnail && fs.existsSync(oldImagePath)) {
                            fs.unlinkSync(oldImagePath);
                        }
                        return res.send({ msg: "Product updated succsefully", flag: 1 });
                    } catch (error) {
                        console.log(error);
                        return res.send({ msg: "Unable to update Product", flag: 0 })
                    }
                })
            }

            await productModel.updateOne(
                { _id: id },
                { ...req.body, colors },
            );
            return res.send({ msg: "Product updated succsefully", flag: 1 });
        } catch (error) {
            console.log(error);
            if (!res.headersSent) {
                res.send({ msg: "Error From ProductController", flag: 0 })
            }
        }
    },
    async multiple(req, res) {
        try {
            const id = req.params.id;
            const product = await ProductModel.findById(id);
            if (!product) {
                return res.send({ msg: "No product found", flag: 0 });
            }

            const images = req.files?.images
                ? [].concat(req.files.images)
                : [];
            if (images.length === 0) {
                return res.send({ msg: "No images uploaded", flag: 0 });
            }

            const allimages = [...(product.images ?? [])];
            const allPromise = [];
            for (const img of images) {
                const ProductImage = createUniqueImageName(img.name)
                const destination = publicPath("images", "product", ProductImage);
                allimages.push(ProductImage)
                allPromise.push(img.mv(destination))
            }

            await Promise.all(allPromise)
            await ProductModel.updateOne(
                { _id: id },
                { images: allimages }
            ).then(
                () => {
                    res.send(
                        {
                            msg: "Product images upload",
                            flag: 1
                        }
                    )
                }
            ).catch(
                () => {
                    res.send(
                        {
                            msg: "Unable to upload product images ",
                            flag: 0
                        }
                    )
                }
            )

        } catch (error) {
            console.log(error)
            if (!res.headersSent) {
                res.send({ msg: "Internal server error", flag: 0 })
            }
        }
    }
}

module.exports = productController;






